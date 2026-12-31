"""Deadline transitions and predictive alerts. Call inside a database transaction."""

from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.audit_outbox import AuditLog, Event, Job
from app.models.escalation import Escalation, SlaAlert
from app.models.grievance import Grievance
from app.models.identity import RoleGrant, User
from app.models.policy import CategoryPolicy, PolicyVersion
from app.services.notifications.outbox import publish
from app.services.sla.prediction import SlaRules, predict

ACTIVE = ("REGISTERED", "ASSIGNED", "IN_PROGRESS", "AWAITING_CONFIRMATION")


def utc_now():
    return datetime.now(timezone.utc)


def _rules(db, grievance):
    active = db.scalar(select(PolicyVersion).where(PolicyVersion.active.is_(True)))
    rules = SlaRules.model_validate(
        (active.configuration if active else {}).get("sla", {})
    )
    rules.hours()
    return rules


def _category(db, grievance):
    active = db.scalar(select(PolicyVersion.id).where(PolicyVersion.active.is_(True)))
    if not active:
        return None
    category = db.get(CategoryPolicy, (active, grievance.category_id))
    original = db.get(CategoryPolicy, (grievance.version_id, grievance.category_id))
    if (
        not category
        or not original
        or any(c.sensitive or c.identity_hiding for c in (category, original))
    ):
        return None
    return category


def _alert(db, grievance, key, reason, risk, now):
    if db.scalar(
        select(SlaAlert.id).where(
            SlaAlert.grievance_id == grievance.id, SlaAlert.trigger_key == key
        )
    ):
        return False
    db.add(
        SlaAlert(
            grievance_id=grievance.id,
            trigger_key=key,
            reason=reason,
            risk=risk,
            created_at=now,
        )
    )
    return True


def _owner(db, department, role):
    return db.scalar(
        select(User.id)
        .join(RoleGrant, RoleGrant.user_id == User.id)
        .where(
            User.active.is_(True),
            RoleGrant.role == role,
            RoleGrant.department_id == department,
        )
        .order_by(User.id)
        .limit(1)
    )


def _notify(db, grievance, key, owner, now, kind, simulated=False):
    db.add(
        Job(
            job_key=f"sla-notify:{grievance.id}:{key}",
            kind="SLA_NOTIFICATION",
            due_at=now,
            payload={
                "grievance_id": str(grievance.id),
                "owner_id": str(owner) if owner else None,
                "kind": kind,
            },
            status="SIMULATED" if simulated else "PENDING",
        )
    )


def mock_escalation(grievance_id, level):
    """Local mock business endpoint. The receipt represents simulated dispatch."""
    return f"mock-escalation:{grievance_id}:{level}"


def _record(db, grievance, action, result, summary, now, correlation):
    db.add(
        Event(
            grievance_id=grievance.id,
            event_type=action,
            payload={"result": result, "summary": summary},
        )
    )
    db.add(
        AuditLog(
            grievance_id=grievance.id,
            actor="AI_SYSTEM",
            correlation_id=correlation,
            action=action,
            result=result,
            summary=summary,
            retrieved_ids={},
            created_at=now,
        )
    )


def escalate_locked(
    db: Session,
    grievance: Grievance,
    trigger: str,
    reason: str,
    now: datetime,
    correlation: str,
    simulated=False,
):
    """Caller holds the grievance row lock. Dispute triggers require a verified feedback event."""
    if db.scalar(
        select(Escalation.id).where(
            Escalation.grievance_id == grievance.id, Escalation.trigger_key == trigger
        )
    ):
        return "REPLAY"
    rules = _rules(db, grievance)
    category = _category(db, grievance)
    if not category:
        return "CATEGORY_UNAVAILABLE"
    if grievance.escalation_level >= 2:
        if _alert(
            db,
            grievance,
            f"intervention:{trigger}",
            "Senior intervention required",
            1,
            now,
        ):
            entered_review = grievance.status != "HUMAN_REVIEW"
            grievance.status = "HUMAN_REVIEW"
            if entered_review:
                publish(db, grievance, "HUMAN_REVIEW")
            grievance.revision += 1
            _record(
                db,
                grievance,
                "SLA_INTERVENTION",
                "HUMAN_REVIEW",
                reason,
                now,
                correlation,
            )
            _notify(
                db,
                grievance,
                f"intervention:{trigger}",
                grievance.owner_id,
                now,
                "HUMAN_INTERVENTION",
                simulated,
            )
        # Record the trigger so the same dispute/deadline cannot be processed again.
        db.add(
            Escalation(
                grievance_id=grievance.id,
                trigger_key=trigger,
                old_owner=grievance.owner_id,
                new_owner=grievance.owner_id,
                old_due_at=grievance.due_at,
                new_due_at=grievance.due_at,
                level=grievance.escalation_level,
                reason=reason,
                created_at=now,
            )
        )
        return "HUMAN_REVIEW"
    next_level = grievance.escalation_level + 1
    role = ("supervisor", "senior_officer")[next_level - 1]
    owner = _owner(db, category.responsible_department_id, role)
    if owner is None:
        if _alert(
            db, grievance, f"routing:{trigger}", f"No active {role} available", 1, now
        ):
            _record(
                db,
                grievance,
                "SLA_ROUTING_REQUIRED",
                "HUMAN_REVIEW",
                f"No active {role} available",
                now,
                correlation,
            )
            _notify(
                db,
                grievance,
                f"routing:{trigger}",
                None,
                now,
                "ROUTING_REQUIRED",
                simulated,
            )
        return "ROUTING_REQUIRED"
    due = now + timedelta(hours=rules.hours()[next_level - 1])
    db.add(
        Escalation(
            grievance_id=grievance.id,
            trigger_key=trigger,
            old_owner=grievance.owner_id,
            new_owner=owner,
            old_due_at=grievance.due_at,
            new_due_at=due,
            level=next_level,
            reason=reason,
            created_at=now,
        )
    )
    grievance.owner_id = owner
    grievance.due_at = due
    grievance.escalation_level = next_level
    grievance.revision += 1
    _record(db, grievance, "SLA_ESCALATED", role.upper(), reason, now, correlation)
    receipt = mock_escalation(grievance.id, next_level)
    _record(db, grievance, "MOCK_ESCALATION", "SIMULATED", receipt, now, correlation)
    # Durable handoff to the notification worker; no external delivery is claimed.
    _notify(db, grievance, trigger, owner, now, "ESCALATION", simulated)
    return "ESCALATED"


def scan(
    db: Session,
    now: datetime,
    correlation: str,
    ids: list[UUID] | None = None,
    simulated=False,
):
    query = select(Grievance).where(Grievance.status.in_(ACTIVE))
    if ids is not None:
        query = query.where(Grievance.id.in_(ids))
    rows = db.scalars(
        query.order_by(Grievance.id)
        .with_for_update(skip_locked=True)
        .execution_options(populate_existing=True)
    ).all()
    counts = {
        "checked": len(rows),
        "alerts": 0,
        "escalated": 0,
        "routing_required": 0,
        "intervention": 0,
    }
    demo_ids = set()
    if not simulated and settings.app_env == "development" and settings.demo_mode:
        for clock in db.scalars(select(Job).where(Job.kind == "DEMO_SLA_CLOCK")):
            demo_ids.update(clock.payload.get("grievance_ids", []))
    for grievance in rows:
        if str(grievance.id) in demo_ids:
            continue
        category = _category(db, grievance)
        if not category:
            continue
        rules = _rules(db, grievance)
        risk = predict(db, grievance, now, rules)
        deadline_key = grievance.due_at.isoformat()
        if risk.level == "BREACHED":
            result = escalate_locked(
                db,
                grievance,
                f"deadline:{deadline_key}",
                "Current SLA deadline missed",
                now,
                correlation,
                simulated,
            )
            if result == "ESCALATED":
                counts["escalated"] += 1
            elif result == "ROUTING_REQUIRED":
                counts["routing_required"] += 1
            elif result == "HUMAN_REVIEW":
                counts["intervention"] += 1
        elif risk.level == "HIGH":
            if _alert(
                db,
                grievance,
                f"prediction:{deadline_key}",
                "; ".join(risk.reasons),
                risk.score,
                now,
            ):
                counts["alerts"] += 1
                _record(
                    db,
                    grievance,
                    "SLA_PREDICTED_RISK",
                    "HIGH",
                    "; ".join(risk.reasons),
                    now,
                    correlation,
                )
                _notify(
                    db,
                    grievance,
                    f"prediction:{deadline_key}",
                    _owner(db, category.responsible_department_id, "supervisor"),
                    now,
                    "PREDICTED_RISK",
                    simulated,
                )
    return counts
