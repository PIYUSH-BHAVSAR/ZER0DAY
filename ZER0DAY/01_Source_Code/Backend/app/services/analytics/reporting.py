"""Operational aggregates and recurrence evidence for authorized administrators."""

import re
from collections import defaultdict
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import func, select

from app.core.config import settings
from app.integrations.observability.tracing import usage_summary
from app.models.audit_outbox import AuditLog, Event, Job
from app.models.escalation import SlaAlert
from app.models.grievance import Grievance
from app.models.incident import Incident
from app.schemas.admin import Analytics, AuditEntry, Hotspot, TechnicalHealth
from app.services.public import projection


def analytics(db, start: datetime, end: datetime, correlation: str):
    rows = db.scalars(
        select(Grievance).where(
            Grievance.submitted_at >= start, Grievance.submitted_at < end
        )
    ).all()
    ids = [g.id for g in rows]
    closed = (
        dict(
            db.execute(
                select(Event.grievance_id, func.max(Event.created_at))
                .where(Event.grievance_id.in_(ids), Event.event_type == "CLOSED")
                .group_by(Event.grievance_id)
            ).all()
        )
        if ids
        else {}
    )
    completed = [g for g in rows if g.status == "CLOSED" and g.id in closed]
    hours = [
        max(0, (closed[g.id] - g.submitted_at).total_seconds() / 3600)
        for g in completed
    ]
    open_rows = [g for g in rows if g.status not in {"CLOSED", "RESOLVED"}]
    at_risk = (
        set(
            db.scalars(
                select(SlaAlert.grievance_id).where(
                    SlaAlert.grievance_id.in_([g.id for g in open_rows]),
                    SlaAlert.trigger_key.like("prediction:%"),
                )
            )
        )
        if open_rows
        else set()
    )
    return Analytics(
        correlation_id=correlation,
        start=start,
        end=end,
        grievances=len(rows),
        incidents=len({g.incident_id for g in rows if g.incident_id}),
        overdue=sum(g.due_at < datetime.now(timezone.utc) for g in open_rows),
        at_risk=len(at_risk),
        completed=len(completed),
        mean_resolution_hours=sum(hours) / len(hours) if hours else None,
    )


def hotspots(db):
    # Only independent incident IDs count. Require an earlier closed incident.
    policies, departments = projection.public_context(db)
    visible = defaultdict(list)
    for grievance in db.scalars(
        select(Grievance).where(Grievance.incident_id.is_not(None))
    ):
        context = projection.eligible(db, grievance, policies, departments)
        if context:
            visible[grievance.incident_id].append((grievance.id, context[0]))
    incidents = db.scalars(
        select(Incident)
        .where(Incident.id.in_(visible.keys()))
        .order_by(Incident.opened_at)
    ).all()
    groups = defaultdict(list)
    for incident in incidents:
        area = visible[incident.id][0][1]
        groups[(area, incident.locality.casefold(), incident.category_id)].append(
            incident
        )
    results = []
    for (area, _, category), group in groups.items():
        recurring = [
            item
            for item in group
            if any(
                prior.closed_at and prior.closed_at < item.opened_at for prior in group
            )
        ]
        if not recurring:
            continue
        incident_ids = [item.id for item in group]
        refs = [ref for incident_id in incident_ids for ref, _ in visible[incident_id]]
        results.append(
            Hotspot(
                area=area,
                category_id=category,
                distinct_incidents=len(group),
                historical_ids=list(map(str, refs)),
                hypothesis="Repeated incidents after closure suggest an inspection may help. Cause remains unverified.",
            )
        )
    return sorted(results, key=lambda r: (-r.distinct_incidents, r.area))


def technical_health(db, now, correlation):
    pending = db.scalar(
        select(func.count())
        .select_from(Job)
        .where(Job.status.in_(("PENDING", "PROCESSING", "RETRY")))
    )
    calls, tokens, cost = usage_summary(now)
    return TechnicalHealth(
        correlation_id=correlation,
        as_of=now,
        demo_mode=settings.demo_mode,
        jobs_pending=pending,
        agent_calls=calls,
        tokens=tokens,
        estimated_cost_usd=cost,
        delivery_mode="MOCK" if settings.mock_integrations else "UNAVAILABLE",
    )


def audit_page(db, page, size):
    def identifier(value, fallback=None):
        return (
            value
            if value and re.fullmatch(r"[A-Z][A-Z0-9_]{0,63}", value)
            else fallback
        )

    def uuid_value(value):
        try:
            return str(UUID(str(value)))
        except (ValueError, TypeError):
            return None

    total = db.scalar(select(func.count()).select_from(AuditLog))
    rows = db.scalars(
        select(AuditLog)
        .order_by(AuditLog.created_at.desc(), AuditLog.id)
        .offset((page - 1) * size)
        .limit(size)
    )
    items = [
        AuditEntry(
            actor=(
                "REVIEWER"
                if row.action
                in {
                    "EVIDENCE_REVIEWED",
                    "REVIEW_ACKNOWLEDGED",
                    "APPROVE_ROUTING",
                    "REJECT_PROPOSAL",
                }
                else uuid_value(row.actor) or identifier(row.actor, "REDACTED")
            ),
            action=identifier(row.action, "REDACTED"),
            timestamp=row.created_at,
            correlation_id=uuid_value(row.correlation_id) or "REDACTED",
            result=identifier(row.result, "REDACTED"),
            policy_rule=identifier(row.rule),
            confidence=row.confidence,
            trace_id=(
                row.trace_id.lower()
                if row.trace_id and re.fullmatch(r"[0-9a-fA-F]{32}", row.trace_id)
                else uuid_value(row.trace_id)
            ),
        )
        for row in rows
    ]
    return items, total
