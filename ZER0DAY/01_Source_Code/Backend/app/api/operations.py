"""Role-scoped operational commands. No provider calls on write paths."""

import json
from datetime import datetime, timezone
from hashlib import sha256
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, aliased

from app.api.analytics import report_page, require
from app.api.dependencies import current_user, session
from app.core.permissions import has_role
from app.models.audit_outbox import AuditLog, DeliveryAttempt, Job, Notification
from app.models.grievance import Grievance, Review
from app.models.incident import Incident
from app.models.policy import CategoryPolicy, Department, PolicyVersion
from app.models.work_order import WorkOrder
from app.schemas.auth import Principal
from app.schemas.common import Page
from app.schemas.intake import Draft
from app.services.incidents.grouping import locality_key
from app.services.notifications.outbox import publish
from app.services.notifications.worker import MAX_ATTEMPTS
from app.services.policy.decision import required_missing
from app.services.policy.registration import directory
from app.services.reviewer_pool import active_reviewers, assign_human_reviews
from app.services.work_orders.coordination import create_plan

router = APIRouter(tags=["portal operations"])


def admin(actor: Principal = Depends(current_user)):
    require(actor, "admin")
    return actor


def technical(actor: Principal = Depends(current_user)):
    require(actor, "super_admin")
    return actor


def conflict(detail):
    raise HTTPException(409, detail)


def audit(db, actor, action, result, summary, gid=None):
    db.add(
        AuditLog(
            actor=str(actor.user_id),
            action=action,
            result=result,
            summary=summary,
            grievance_id=gid,
            correlation_id=str(uuid4()),
            retrieved_ids={},
        )
    )


class RuleEdit(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    expected_version: int = Field(gt=0)
    category_id: str
    department_id: str
    sla_days: int = Field(ge=1, le=365)
    priority: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    required_fields: list[
        Literal["duration", "severity", "affected_population", "attachments"]
    ]
    additional_category_ids: list[str] | None = None


class Apply(RuleEdit):
    checksum: str


class Preview(BaseModel):
    version: int
    checksum: str
    department: str
    changes: list[str]


class DepartmentOption(BaseModel):
    department_id: str
    department_name: str


@router.get("/admin/departments", response_model=list[DepartmentOption])
def departments(actor=Depends(admin), db: Session = Depends(session)):
    return db.scalars(select(Department).order_by(Department.department_id)).all()


def validate_edit(db, body, lock=False):
    stmt = select(PolicyVersion).where(PolicyVersion.active.is_(True))
    active = db.scalar(stmt.with_for_update() if lock else stmt)
    if not active or active.sequence != body.expected_version:
        conflict("Policy changed. Refresh the rules before editing.")
    rule = db.get(CategoryPolicy, (active.id, body.category_id))
    department = db.get(Department, body.department_id)
    if (
        not rule
        or not department
        or len(set(body.required_fields)) != len(body.required_fields)
    ):
        raise HTTPException(422, "Unknown category, department or repeated field.")
    if (
        rule.sensitive or rule.identity_hiding
    ) and body.department_id != rule.responsible_department_id:
        raise HTTPException(422, "Restricted routing cannot be reassigned here.")
    secondary = body.additional_category_ids
    if secondary is not None:
        if len(secondary) != len(set(secondary)) or body.category_id in secondary:
            raise HTTPException(422, "Repeated or primary secondary category.")
        for category_id in secondary:
            allowed = db.get(CategoryPolicy, (active.id, category_id))
            if not allowed or allowed.sensitive or allowed.identity_hiding:
                raise HTTPException(422, "Unknown or restricted secondary category.")
    if set(rule.required_fields) - {
        "duration",
        "severity",
        "affected_population",
        "attachments",
    }:
        conflict("This rule has custom fields requiring a separate schema update.")
    updates = dict(
        sla_days=body.sla_days,
        default_priority=body.priority,
        required_fields=sorted(body.required_fields),
    )
    if rule.responsible_department_id != body.department_id:
        updates.update(
            responsible_department_id=body.department_id,
            responsible_department=department.department_name,
            default_assignee=department.department_name + " - Duty Officer (Demo)",
        )
    changes = [
        f"{k}: {getattr(rule, k)} → {v}"
        for k, v in updates.items()
        if getattr(rule, k) != v
    ]
    old_secondary = active.configuration.get("decision", {}).get("additional_categories", {}).get(body.category_id, [])
    if secondary is not None and secondary != old_secondary:
        changes.append(f"additional categories: {old_secondary} → {secondary}")
    if not changes:
        raise HTTPException(422, "Change at least one field.")
    digest = sha256(
        json.dumps(
            [active.checksum, rule.category_id, updates, secondary], sort_keys=True
        ).encode()
    ).hexdigest()
    return (
        active,
        updates,
        Preview(
            version=active.sequence + 1,
            checksum=digest,
            department=department.department_name,
            changes=changes,
        ),
    )


@router.post("/admin/policies/validate")
def validate(
    body: RuleEdit, actor=Depends(admin), db: Session = Depends(session)
) -> Preview:
    return validate_edit(db, body)[2]


@router.post("/admin/policies/apply")
def apply(body: Apply, actor=Depends(admin), db: Session = Depends(session)) -> Preview:
    with db.begin():
        active, updates, preview = validate_edit(db, body, True)
        if preview.checksum != body.checksum:
            conflict("Preview expired. Validate again.")
        active.active = False
        db.flush()
        version = PolicyVersion(
            sequence=preview.version,
            checksum=preview.checksum,
            configuration={
                **active.configuration,
                "decision": {
                    **active.configuration.get("decision", {}),
                    "additional_categories": {
                        **active.configuration.get("decision", {}).get("additional_categories", {}),
                        **({body.category_id: body.additional_category_ids} if body.additional_category_ids is not None else {}),
                    },
                },
            },
            active=True,
        )
        db.add(version)
        db.flush()
        for old in db.scalars(
            select(CategoryPolicy).where(CategoryPolicy.version_id == active.id)
        ).all():
            values = {
                col.name: getattr(old, col.name)
                for col in CategoryPolicy.__table__.columns
            }
            if old.category_id == body.category_id:
                values.update(updates)
            db.add(CategoryPolicy(**{**values, "version_id": version.id}))
        audit(
            db,
            actor,
            "POLICY_APPLIED",
            "APPLIED",
            f"{body.category_id} policy {preview.version}",
        )
    return preview


class DepartmentReview(BaseModel):
    grievance_id: UUID
    reference: str
    department_id: str
    revision: int
    restricted: bool
    review_id: UUID | None
    reason: str | None
    description: str | None
    can_route: bool


@router.get("/department/reviews", response_model=Page[DepartmentReview])
def department_reviews(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    if not has_role(actor, "reviewer"):
        raise HTTPException(403, "Reviewer access required")
    with db.begin():
        assign_human_reviews(db)
    g, stored = Grievance, CategoryPolicy
    original, active = aliased(CategoryPolicy), aliased(CategoryPolicy)
    pending = (
        select(Review.id)
        .where(Review.grievance_id == g.id, Review.status == "PENDING")
        .order_by(Review.created_at.desc(), Review.id.desc())
        .limit(1)
        .correlate(g)
        .scalar_subquery()
    )
    protected = (
        stored.sensitive
        | stored.identity_hiding
        | original.sensitive
        | original.identity_hiding
        | active.sensitive
        | active.identity_hiding
    )
    stmt = (
        select(
            g.id.label("grievance_id"),
            g.reference,
            stored.responsible_department_id.label("department_id"),
            g.revision,
            protected.label("restricted"),
            pending.label("review_id"),
            case((~protected, Review.reason)).label("reason"),
            case((~protected, g.facts["description"].astext)).label("description"),
            (~protected & g.incident_id.is_(None) & pending.is_not(None)).label(
                "can_route"
            ),
        )
        .select_from(g)
        .join(
            stored,
            (stored.version_id == g.version_id) & (stored.category_id == g.category_id),
        )
        .join(
            original,
            (original.version_id == g.original_version_id)
            & (original.category_id == g.original_category_id),
        )
        .join(PolicyVersion, PolicyVersion.active.is_(True))
        .join(
            active,
            (active.version_id == PolicyVersion.id)
            & (active.category_id == g.category_id),
        )
        .outerjoin(Review, Review.id == pending)
        .where(
            g.status == "HUMAN_REVIEW",
            Review.reviewer_id == actor.user_id,
            active.responsible_department_id == stored.responsible_department_id,
        )
        .order_by(g.due_at, g.id)
    )
    return report_page(db, stmt, page, size)


class ReviewAcknowledgement(BaseModel):
    revision: int = Field(gt=0)
    reason: str = Field(min_length=3, max_length=500)


@router.post("/department/reviews/{grievance_id}/acknowledge")
def acknowledge_department_review(
    grievance_id: UUID,
    body: ReviewAcknowledgement,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> dict[str, str]:
    with db.begin():
        review = db.scalar(
            select(Review)
            .where(Review.grievance_id == grievance_id, Review.status == "PENDING")
            .order_by(Review.created_at.desc(), Review.id.desc())
            .limit(1)
            .with_for_update()
        )
        grievance = db.get(Grievance, grievance_id, with_for_update=True)
        rule = (
            db.get(CategoryPolicy, (grievance.version_id, grievance.category_id))
            if grievance
            else None
        )
        if rule is None:
            raise HTTPException(404, "Review unavailable")
        reviewer_scope(actor, review)
        current = db.scalar(
            select(PolicyVersion.id)
            .where(PolicyVersion.active.is_(True))
            .with_for_update(read=True)
        )
        live = (
            db.get(CategoryPolicy, (current, grievance.category_id))
            if current
            else None
        )
        original = db.get(
            CategoryPolicy,
            (grievance.original_version_id, grievance.original_category_id),
        )
        if (
            not live
            or live.responsible_department_id != rule.responsible_department_id
            or not original
        ):
            conflict("Policy changed. Reassessment required.")
        if grievance.status != "HUMAN_REVIEW" or grievance.revision != body.revision:
            conflict("Case changed. Refresh the review queue.")
        if len(body.reason.strip()) < 3:
            raise HTTPException(422, "Provide a reason.")
        if (
            review
            and not grievance.incident_id
            and not any(
                category.sensitive or category.identity_hiding
                for category in (rule, original, live)
            )
        ):
            conflict("Use a routing decision for this case.")
        review.status = "ACKNOWLEDGED"
        grievance.revision += 1
        audit(
            db,
            actor,
            "REVIEW_ACKNOWLEDGED",
            "ACKNOWLEDGED",
            body.reason.strip(),
            grievance.id,
        )
        return {"status": "ACKNOWLEDGED"}


class ReviewDecision(BaseModel):
    revision: int = Field(gt=0)
    action: Literal["APPROVE_ROUTING", "REJECT_PROPOSAL"]
    reason: str = Field(min_length=3, max_length=500)


@router.post("/admin/reviews/{review_id}/decision")
def decide(
    review_id: UUID,
    body: ReviewDecision,
    actor=Depends(admin),
    db: Session = Depends(session),
) -> dict[str, str]:
    return decide_routing(db, review_id, body, actor)


def reviewer_scope(actor, review):
    if (
        not has_role(actor, "reviewer")
        or not review
        or review.reviewer_id != actor.user_id
    ):
        raise HTTPException(404, "Review unavailable")


@router.post("/department/reviews/{review_id}/decision")
def reviewer_decision(
    review_id: UUID,
    body: ReviewDecision,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> dict[str, str]:
    return decide_routing(db, review_id, body, actor, reviewer=True)


def decide_routing(db, review_id, body, actor, *, reviewer=False):
    with db.begin():
        review = db.get(Review, review_id, with_for_update=True)
        if reviewer:
            reviewer_scope(actor, review)
        elif active_reviewers(db):
            raise HTTPException(403, "Routing decisions belong to the reviewer pool.")
        if not review or review.status != "PENDING":
            conflict("Review is no longer pending.")
        g = db.get(Grievance, review.grievance_id, with_for_update=True)
        if g.revision != body.revision or g.status != "HUMAN_REVIEW" or g.incident_id:
            conflict("Case changed or requires an incident review.")
        current = db.scalar(
            select(PolicyVersion)
            .where(PolicyVersion.active.is_(True))
            .with_for_update(read=True)
        )
        rule = db.get(CategoryPolicy, (g.version_id, g.category_id))
        original = db.get(
            CategoryPolicy, (g.original_version_id, g.original_category_id)
        )
        live = db.get(CategoryPolicy, (current.id, g.category_id)) if current else None
        if (
            not live
            or not rule
            or live.responsible_department_id != rule.responsible_department_id
        ):
            conflict("Policy changed. Reassessment required.")
        if any(
            not x or x.identity_hiding or x.sensitive for x in [rule, original, live]
        ):
            raise HTTPException(403, "Restricted case requires a designated reviewer.")
        if len(body.reason.strip()) < 3:
            raise HTTPException(422, "Provide a reason.")
        if body.action == "APPROVE_ROUTING":
            draft = Draft.model_validate(g.facts)
            if (
                required_missing(rule, draft)
                or required_missing(live, draft)
                or not draft.locality
                or not draft.taluka
            ):
                conflict("Required details missing.")
            if g.category_id not in directory(db, current.id, draft.taluka):
                conflict("Department jurisdiction is unverified.")
            incident = Incident(
                category_id=g.category_id,
                locality=locality_key(draft.taluka, draft.locality),
            )
            db.add(incident)
            db.flush()
            g.incident_id = incident.id
            g.status = "ASSIGNED"
            create_plan(
                db,
                g,
                [
                    dict(
                        key="inspect",
                        action="Inspect and address " + rule.subcategory,
                        department_id=rule.responsible_department_id,
                        sla_days=rule.sla_days,
                        depends_on=[],
                    )
                ],
                str(uuid4()),
            )
            publish(db, g, "ASSIGNED")
            review.status = "REVIEWED"
        else:
            review.status = "RETURNED"
            db.add(
                Review(grievance_id=g.id, status="PENDING", reason="ROUTING_RETURNED")
            )
        review.reviewer_id = actor.user_id
        g.revision += 1
        audit(db, actor, body.action, review.status, body.reason.strip(), g.id)
        return {"status": review.status}


class Performance(DepartmentOption):
    total: int
    completed: int
    overdue: int
    reviewing: int


@router.get("/admin/performance", response_model=list[Performance])
def performance(actor=Depends(admin), db: Session = Depends(session)):
    d, w = Department, WorkOrder
    count = func.count(w.id)
    return (
        db.execute(
            select(
                d.department_id,
                d.department_name,
                count.label("total"),
                count.filter(w.status == "COMPLETED").label("completed"),
                count.filter(w.status != "COMPLETED", w.due_at < func.now()).label(
                    "overdue"
                ),
                count.filter(w.status == "EVIDENCE_REVIEW").label("reviewing"),
            )
            .outerjoin(w, w.department_id == d.department_id)
            .group_by(d.department_id, d.department_name)
            .order_by(count.desc(), d.department_id)
        )
        .mappings()
        .all()
    )


class Delivery(BaseModel):
    id: UUID
    channel: str
    status: str
    next_attempt_at: datetime | None
    attempts: int
    last_outcome: str | None


def attempts():
    return (
        select(func.count(DeliveryAttempt.id))
        .where(DeliveryAttempt.notification_id == Notification.id)
        .correlate(Notification)
        .scalar_subquery()
    )


def last_outcome():
    return (
        select(DeliveryAttempt.outcome)
        .where(DeliveryAttempt.notification_id == Notification.id)
        .order_by(DeliveryAttempt.attempt.desc())
        .limit(1)
        .correlate(Notification)
        .scalar_subquery()
    )


@router.get("/super-admin/notifications", response_model=Page[Delivery])
def deliveries(
    page: int = Query(1, ge=1), actor=Depends(technical), db: Session = Depends(session)
):
    n = Notification
    return report_page(
        db,
        select(
            n.id,
            n.channel,
            n.status,
            n.next_attempt_at,
            attempts().label("attempts"),
            last_outcome().label("last_outcome"),
        ).order_by(case((n.status == "FAILED", 0), else_=1), n.next_attempt_at, n.id),
        page,
        20,
    )


@router.post("/super-admin/jobs/{job_id}/retry")
def retry_job(
    job_id: UUID, actor=Depends(technical), db: Session = Depends(session)
) -> dict[str, str]:
    with db.begin():
        j = db.get(Job, job_id, with_for_update=True)
        if (
            not j
            or j.status != "FAILED"
            or j.kind != "SLA_NOTIFICATION"
            or j.lease_until
            and j.lease_until > datetime.now(timezone.utc)
        ):
            conflict("Only unleased failed SLA notification jobs can be retried.")
        try:
            gid = UUID(j.payload["grievance_id"])
            if j.payload.get("owner_id"):
                UUID(j.payload["owner_id"])
        except (KeyError, TypeError, AttributeError, ValueError):
            conflict("Invalid job payload.")
        if not db.get(Grievance, gid) or not j.payload.get("kind"):
            conflict("Repair the missing job source first.")
        j.status = "PENDING"
        j.lease_until = j.worker = None
        j.due_at = datetime.now(timezone.utc)
        audit(db, actor, "JOB_RETRY", "PENDING", str(j.id))
    return {"status": "PENDING"}


class DeliveryCommand(BaseModel):
    action: Literal["retry", "cancel"]
    attempts: int = Field(ge=0)


@router.post("/super-admin/notifications/{notification_id}")
def manage_delivery(
    notification_id: UUID,
    body: DeliveryCommand,
    actor=Depends(technical),
    db: Session = Depends(session),
) -> dict[str, str]:
    with db.begin():
        n = db.get(Notification, notification_id, with_for_update=True)
        if not n:
            raise HTTPException(404, "Delivery unavailable.")
        count, outcome = db.execute(
            select(attempts(), last_outcome())
            .select_from(Notification)
            .where(Notification.id == n.id)
        ).one()
        if count != body.attempts:
            conflict("Delivery changed. Refresh first.")
        if body.action == "cancel":
            if n.status not in {"PENDING", "RETRY"}:
                conflict("Cannot cancel this delivery.")
            n.status = "CANCELLED"
            n.next_attempt_at = None
        else:
            if n.status != "FAILED" or count >= MAX_ATTEMPTS or outcome != "FAILED":
                conflict(
                    "Only definite failures below the attempt limit may be retried."
                )
            n.status = "RETRY"
            n.next_attempt_at = datetime.now(timezone.utc)
        audit(db, actor, "DELIVERY_" + body.action.upper(), n.status, str(n.id))
        return {"status": n.status}


class Execution(BaseModel):
    id: UUID
    action: str
    result: str
    created_at: datetime
    confidence: float | None
    rule: str | None
    trace_id: str | None


def executions_query():
    a = AuditLog
    return (
        select(
            a.id,
            case(
                (a.action.op("~")("^[A-Z][A-Z0-9_]{0,63}$"), a.action), else_="REDACTED"
            ).label("action"),
            case(
                (a.result.op("~")("^[A-Z][A-Z0-9_]{0,63}$"), a.result), else_="REDACTED"
            ).label("result"),
            a.created_at,
            a.confidence,
            case((a.rule.op("~")("^[A-Z][A-Z0-9_]{0,63}$"), a.rule)).label("rule"),
            case((a.trace_id.op("~")("^[0-9a-fA-F]{32}$"), a.trace_id)).label(
                "trace_id"
            ),
        )
        .where(a.actor == "AI_SYSTEM")
        .order_by(a.created_at.desc(), a.id)
    )


@router.get("/super-admin/agents/executions", response_model=Page[Execution])
def executions(
    page: int = Query(1, ge=1), actor=Depends(technical), db: Session = Depends(session)
):
    return report_page(db, executions_query(), page, 20)


class Span(BaseModel):
    name: str
    type: str
    start_time: datetime
    end_time: datetime | None
    tokens: int | None
    cost: float | None


class ExecutionTrace(BaseModel):
    execution: Execution
    spans: list[Span]
    state: str


@router.get("/super-admin/agents/executions/{execution_id}/trace")
def trace(
    execution_id: UUID, actor=Depends(technical), db: Session = Depends(session)
) -> ExecutionTrace:
    from app.integrations.observability.tracing import tracer

    row = (
        db.execute(executions_query().where(AuditLog.id == execution_id))
        .mappings()
        .first()
    )
    if not row:
        raise HTTPException(404, "Execution unavailable.")
    result = ExecutionTrace(
        execution=Execution(**row), spans=[], state="No trace recorded"
    )
    if not row.trace_id:
        return result
    result.state = "Trace provider unavailable"
    try:
        client = tracer()
        if not client:
            return result
        batch = client.api.observations.get_many(
            trace_id=row.trace_id,
            fields="basic,usage",
            limit=100,
            request_options={"timeout_in_seconds": 4, "max_retries": 0},
        )
        for item in batch.data:
            if item.trace_id != row.trace_id:
                continue
            usage = item.usage_details or {}
            result.spans.append(
                Span(
                    name=item.name or "Unnamed",
                    type=item.type,
                    start_time=item.start_time,
                    end_time=item.end_time,
                    tokens=usage.get("total_tokens", usage.get("total")),
                    cost=item.total_cost,
                )
            )
        result.state = (
            "First 100 observations"
            if batch.meta.cursor
            else (
                "Recorded observations" if result.spans else "No observations returned"
            )
        )
    except Exception:
        result.spans = []
    return result
