"""Role-scoped operational reporting and anonymous aggregate projections."""

from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import case, func, literal, select
from sqlalchemy.orm import Session

from app.api.dependencies import current_user, session
from app.core.permissions import has_role
from app.models.audit_outbox import Job
from app.models.escalation import Escalation
from app.models.grievance import Grievance, Review
from app.models.policy import CategoryPolicy, PolicyVersion
from app.schemas.admin import Analytics, AuditEntry, Hotspot, TechnicalHealth
from app.schemas.auth import Principal
from app.schemas.common import Page
from app.schemas.public import PublicIssue, PublicStats
from app.services.analytics import reporting
from app.services.public import projection
from app.services.reviewer_pool import active_reviewers

router = APIRouter(tags=["analytics"])


def now():
    return datetime.now(timezone.utc)


def require(actor, role):
    if not has_role(actor, role):
        raise HTTPException(403, "Access denied")


def page_of(items, page, size):
    return dict(
        items=items[(page - 1) * size : page * size],
        total=len(items),
        page=page,
        page_size=size,
        correlation_id=str(uuid4()),
    )


@router.get("/admin/analytics", response_model=Analytics)
def analytics(
    start: datetime | None = None,
    end: datetime | None = None,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "admin")
    end = end or now()
    start = start or end - timedelta(days=30)
    if (
        not start.tzinfo
        or not end.tzinfo
        or start >= end
        or end - start > timedelta(days=366)
    ):
        raise HTTPException(422, "Provide an aware date range of at most 366 days")
    return reporting.analytics(
        db, start.astimezone(timezone.utc), end.astimezone(timezone.utc), str(uuid4())
    )


@router.get("/admin/hotspots", response_model=Page[Hotspot])
def hotspots(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "admin")
    return page_of(reporting.hotspots(db), page, size)


@router.get("/super-admin/health", response_model=TechnicalHealth)
def health(actor: Principal = Depends(current_user), db: Session = Depends(session)):
    require(actor, "super_admin")
    return reporting.technical_health(db, now(), str(uuid4()))


@router.get("/admin/audit-logs", response_model=Page[AuditEntry])
def audit_logs(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "admin")
    items, total = reporting.audit_page(db, page, size)
    return dict(
        items=items, total=total, page=page, page_size=size, correlation_id=str(uuid4())
    )


@router.get("/public/grievances", response_model=Page[PublicIssue])
def public_issues(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    db: Session = Depends(session),
):
    items, _ = projection.project(db, now(), str(uuid4()))
    return page_of(items, page, size)


@router.get("/public/stats", response_model=PublicStats)
def public_stats(db: Session = Depends(session)):
    _, stats = projection.project(db, now(), str(uuid4()))
    return stats


class ReviewSummary(BaseModel):
    review_id: UUID | None
    revision: int
    reason: str | None
    routing: str | None
    priority: str
    submitted_at: datetime
    due_at: datetime


class RuleSummary(BaseModel):
    sequence: int
    category_id: str
    category: str
    subcategory: str
    responsible_department_id: str
    responsible_department: str
    sla_days: int
    default_priority: str
    required_fields: list[str]
    sensitive: bool
    identity_hiding: bool
    auto_resolution_allowed: bool


class EscalationSummary(BaseModel):
    created_at: datetime
    level: int
    old_due_at: datetime
    new_due_at: datetime


class JobSummary(BaseModel):
    id: UUID
    kind: str
    status: str
    due_at: datetime


class TechnicalEvent(BaseModel):
    action: str
    timestamp: datetime
    result: str
    trace_id: str | None


def report_page(db, stmt, page, size):
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    rows = db.execute(stmt.offset((page - 1) * size).limit(size)).mappings()
    return dict(
        items=[dict(r) for r in rows],
        total=total,
        page=page,
        page_size=size,
        correlation_id=str(uuid4()),
    )


@router.get("/admin/reviews", response_model=Page[ReviewSummary])
def reviews(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "admin")
    from sqlalchemy.orm import aliased

    g = Grievance
    c = CategoryPolicy
    orig = aliased(c)
    live = aliased(c)
    allowed = (
        ~c.sensitive
        & ~c.identity_hiding
        & ~orig.sensitive
        & ~orig.identity_hiding
        & g.incident_id.is_(None)
        & ~live.sensitive
        & ~live.identity_hiding
        & (live.responsible_department_id == c.responsible_department_id)
    )
    return report_page(
        db,
        select(
            g.priority,
            g.submitted_at,
            g.due_at,
            g.revision,
            case((allowed, Review.id)).label("review_id")
            if not active_reviewers(db)
            else literal(None).label("review_id"),
            case((allowed, Review.reason)).label("reason"),
            case((allowed, c.subcategory + " → " + c.responsible_department)).label(
                "routing"
            ),
        )
        .select_from(g)
        .join(c, (c.category_id == g.category_id) & (c.version_id == g.version_id))
        .join(
            orig,
            (orig.category_id == g.original_category_id)
            & (orig.version_id == g.original_version_id),
        )
        .join(PolicyVersion, PolicyVersion.active.is_(True))
        .join(
            live,
            (live.version_id == PolicyVersion.id) & (live.category_id == g.category_id),
        )
        .outerjoin(Review, (Review.grievance_id == g.id) & (Review.status == "PENDING"))
        .where(g.status == "HUMAN_REVIEW")
        .order_by(g.due_at, g.id),
        page,
        size,
    )


@router.get("/admin/policies/active", response_model=Page[RuleSummary])
@router.get("/admin/sla-config", response_model=Page[RuleSummary])
def active_rules(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "admin")
    c = CategoryPolicy
    stmt = (
        select(
            PolicyVersion.sequence,
            c.category_id,
            c.category,
            c.subcategory,
            c.responsible_department_id,
            c.responsible_department,
            c.sla_days,
            c.default_priority,
            c.required_fields,
            c.sensitive,
            c.identity_hiding,
            c.auto_resolution_allowed,
        )
        .join(PolicyVersion, PolicyVersion.id == c.version_id)
        .where(PolicyVersion.active.is_(True))
        .order_by(c.category_id)
    )
    return report_page(db, stmt, page, size)


@router.get("/admin/escalations", response_model=Page[EscalationSummary])
def escalations(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "admin")
    e = Escalation
    return report_page(
        db,
        select(e.created_at, e.level, e.old_due_at, e.new_due_at).order_by(
            e.created_at.desc(), e.id
        ),
        page,
        size,
    )


@router.get("/super-admin/jobs", response_model=Page[JobSummary])
def jobs(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "super_admin")
    pending = case((Job.status.in_(("PENDING", "PROCESSING", "RETRY")), 0), else_=1)
    return report_page(
        db,
        select(Job.id, Job.kind, Job.status, Job.due_at).order_by(
            pending, Job.due_at, Job.id
        ),
        page,
        size,
    )


@router.get("/super-admin/audit-logs", response_model=Page[TechnicalEvent])
def technical_events(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100, alias="page_size"),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    require(actor, "super_admin")
    rows, total = reporting.audit_page(db, page, size)
    return dict(
        items=[
            r.model_dump(include={"action", "timestamp", "result", "trace_id"})
            for r in rows
        ],
        total=total,
        page=page,
        page_size=size,
        correlation_id=str(uuid4()),
    )
