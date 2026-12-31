"""Department-scoped work board and guarded work-order actions."""

from datetime import datetime
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import current_user, session
from app.api.sla import RiskView, risk
from app.core.permissions import can_view_department, has_role
from app.models.evidence import Evidence
from app.models.grievance import Grievance
from app.models.work_order import TaskDependency, WorkOrder
from app.schemas.auth import Principal
from app.services.evidence import verification
from app.services.identity import AccessDenied
from app.services.reviewer_pool import (
    ASSIGNED_REVIEWER,
    active_reviewers,
    assign_pending_evidence,
    assigned_to,
    current_evidence_query,
    public_assessment,
)
from app.services.work_orders import coordination

router = APIRouter(prefix="/work-orders", tags=["work orders"])


class OrderView(BaseModel):
    id: UUID
    incident_id: UUID
    department_id: str
    owner_id: UUID | None
    action: str
    status: str
    due_at: str
    priority: str
    revision: int
    prerequisite_ids: list[UUID]


class StatusChange(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=1)
    status: str = Field(max_length=40)


class TransferRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=1)
    destination: str = Field(min_length=1, max_length=100)
    reason: str = Field(min_length=1, max_length=400)


def view(db, order):
    prerequisites = list(
        db.scalars(
            select(TaskDependency.prerequisite_id).where(
                TaskDependency.task_id == order.id
            )
        )
    )
    return OrderView(
        id=order.id,
        incident_id=order.incident_id,
        department_id=order.department_id,
        owner_id=order.owner_id,
        action=order.action,
        status=order.status,
        due_at=order.due_at.isoformat(),
        priority=order.priority,
        revision=order.revision,
        prerequisite_ids=prerequisites,
    )


@router.get("", response_model=list[OrderView])
def board(actor: Principal = Depends(current_user), db: Session = Depends(session)):
    if has_role(actor, "reviewer"):
        with db.begin():
            assign_pending_evidence(db)
        assigned_orders = (
            current_evidence_query()
            .with_only_columns(Evidence.task_id)
            .where(Evidence.assessment[ASSIGNED_REVIEWER].astext == str(actor.user_id))
        )
        return [
            view(db, order)
            for order in db.scalars(
                select(WorkOrder)
                .where(WorkOrder.id.in_(assigned_orders))
                .order_by(WorkOrder.due_at)
                .limit(200)
            )
        ]
    departments = {
        grant.department_id
        for grant in actor.grants
        if grant.department_id
        and any(
            has_role(actor, role, grant.department_id)
            for role in ("officer", "supervisor", "senior_officer")
        )
    }
    if not departments:
        raise HTTPException(403, "Department access required")
    orders = db.scalars(
        select(WorkOrder)
        .where(WorkOrder.department_id.in_(departments))
        .order_by(WorkOrder.due_at)
        .limit(200)
    )
    return [view(db, order) for order in orders]


@router.patch("/{order_id}/status", response_model=OrderView)
def change_status(
    order_id: UUID,
    body: StatusChange,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    try:
        order = coordination.transition(
            db, actor, order_id, body.revision, body.status, str(uuid4())
        )
        result = view(db, order)
        db.commit()
        return result
    except AccessDenied:
        db.rollback()
        raise HTTPException(403, "Department access required") from None
    except coordination.WorkConflict as error:
        db.rollback()
        raise HTTPException(409, str(error)) from None


@router.post("/{order_id}/transfer", response_model=OrderView)
def move_order(
    order_id: UUID,
    body: TransferRequest,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    try:
        order = coordination.transfer(
            db,
            actor,
            order_id,
            body.revision,
            body.destination,
            body.reason,
            str(uuid4()),
        )
        result = view(db, order)
        db.commit()
        return result
    except AccessDenied:
        db.rollback()
        raise HTTPException(403, "Department access required") from None
    except coordination.WorkConflict as error:
        db.rollback()
        raise HTTPException(409, str(error)) from None


class EvidenceReview(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=1)
    approve: bool
    reason: str = Field(min_length=1, max_length=400)


class EvidenceView(BaseModel):
    id: UUID
    assessment: dict
    status: str
    revision: int


class EvidenceRecord(BaseModel):
    approval_block: str | None = None
    review_allowed: bool = False
    id: UUID
    stage: str
    assessment: dict | None
    received_at: datetime


class Intelligence(BaseModel):
    reference: str
    recommended_solution: str | None
    historical_ids: list[str]
    rationale: str | None
    confidence: float | None
    possible_cause: str | None
    sla: RiskView | None


@router.get("/{order_id}/intelligence")
def intelligence(
    order_id: UUID,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> list[Intelligence]:
    try:
        order = coordination._locked(db, order_id)
        if has_role(actor, "reviewer") and assigned_to(db, order.id, actor.user_id):
            return []
        if not can_view_department(actor, order.department_id, restricted=False):
            raise AccessDenied
        rows = []
        for g in verification.authorize_incident(db, order.incident_id):
            d = (g.priority_inputs or {}).get("decision", {})
            try:
                prediction = risk(g.id, actor, db)
            except HTTPException as exc:
                if exc.status_code != 403:
                    raise
                continue
            rows.append(
                Intelligence(
                    reference=g.reference,
                    recommended_solution=d.get("recommended_solution"),
                    historical_ids=d.get("historical_ids", []),
                    rationale=d.get("rationale"),
                    confidence=d.get("confidence"),
                    possible_cause=d.get("possible_cause"),
                    sla=prediction,
                )
            )
        return rows
    except AccessDenied:
        raise HTTPException(403, "Department access required") from None
    except coordination.WorkConflict:
        raise HTTPException(404, "Work order unavailable") from None


@router.get("/{order_id}/evidence", response_model=list[EvidenceRecord])
def list_evidence(
    order_id: UUID,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    try:
        order = coordination._locked(db, order_id)
        reviewer_evidence = (
            assigned_to(db, order.id, actor.user_id)
            if has_role(actor, "reviewer")
            else None
        )
        if not reviewer_evidence and not can_view_department(
            actor, order.department_id, restricted=False
        ):
            raise AccessDenied
        grievances = verification.authorize_incident(db, order.incident_id)
        ids = [g.id for g in grievances]
        pool_enabled = bool(active_reviewers(db))
        can_review = bool(reviewer_evidence) or (
            not pool_enabled
            and any(
                has_role(actor, role, order.department_id)
                for role in ("supervisor", "senior_officer")
            )
        )
        rows = db.scalars(
            select(Evidence)
            .where(
                Evidence.grievance_id.in_(ids),
                (
                    (Evidence.id == reviewer_evidence.id)
                    if reviewer_evidence
                    else (Evidence.task_id == order.id)
                )
                | (Evidence.stage == "INTAKE"),
            )
            .order_by(Evidence.received_at)
        )
        return [
            {
                "id": e.id,
                "stage": e.stage,
                "assessment": public_assessment(e.assessment),
                "approval_block": verification.approval_block(e.assessment),
                "review_allowed": can_review and e.uploader_id != actor.user_id,
                "received_at": e.received_at,
            }
            for e in rows
        ]
    except AccessDenied:
        raise HTTPException(403, "Department access required") from None
    except coordination.WorkConflict:
        raise HTTPException(404, "Work order unavailable") from None


@router.post("/{order_id}/evidence", response_model=EvidenceView)
async def upload_evidence(
    order_id: UUID,
    request: Request,
    revision: int = Query(ge=1),
    captured_at: datetime | None = None,
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    accuracy: float | None = Query(default=None, ge=0, le=10000),
    visual_consent: bool = False,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    from app.agents.verification.assessment import MAX_BYTES

    values = (latitude, longitude, accuracy)
    if any(v is not None for v in values) and not all(v is not None for v in values):
        raise HTTPException(422, "Provide latitude, longitude and accuracy together")
    gps = (
        dict(latitude=latitude, longitude=longitude, accuracy=accuracy)
        if all(v is not None for v in values)
        else None
    )
    content = bytearray()
    async for chunk in request.stream():
        if len(content) + len(chunk) > MAX_BYTES:
            raise HTTPException(413, "Image exceeds size limit")
        content.extend(chunk)
    try:
        evidence = verification.submit(
            db,
            actor,
            order_id,
            revision,
            bytes(content),
            request.headers.get("content-type", "").split(";")[0],
            gps,
            captured_at,
            visual_consent,
            str(uuid4()),
        )
        order = coordination._locked(db, order_id)
        result = EvidenceView(
            id=evidence.id,
            assessment=public_assessment(evidence.assessment),
            status=order.status,
            revision=order.revision,
        )
        db.commit()
        return result
    except AccessDenied:
        db.rollback()
        raise HTTPException(403, "Department access required") from None
    except coordination.WorkConflict as error:
        db.rollback()
        raise HTTPException(409, str(error)) from None
    except ValueError as error:
        db.rollback()
        raise HTTPException(422, str(error)) from None


@router.post("/{order_id}/evidence/{evidence_id}/review", response_model=OrderView)
def review_evidence(
    order_id: UUID,
    evidence_id: UUID,
    body: EvidenceReview,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    try:
        order = verification.review(
            db,
            actor,
            order_id,
            evidence_id,
            body.revision,
            body.approve,
            body.reason,
            str(uuid4()),
        )
        result = view(db, order)
        db.commit()
        return result
    except AccessDenied:
        db.rollback()
        raise HTTPException(403, "Supervisor access required") from None
    except coordination.WorkConflict as error:
        db.rollback()
        raise HTTPException(409, str(error)) from None


@router.get("/{order_id}/evidence/{evidence_id}/image")
def evidence_image(
    order_id: UUID,
    evidence_id: UUID,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    try:
        order = coordination._locked(db, order_id)
        reviewer_evidence = (
            assigned_to(db, order.id, actor.user_id)
            if has_role(actor, "reviewer")
            else None
        )
        if not reviewer_evidence and not can_view_department(
            actor, order.department_id, restricted=False
        ):
            raise AccessDenied
        evidence = db.get(Evidence, evidence_id)
        if (
            reviewer_evidence
            and evidence
            and evidence.stage != "INTAKE"
            and evidence.id != reviewer_evidence.id
        ):
            raise AccessDenied
        grievance = db.get(Grievance, evidence.grievance_id) if evidence else None
        if (
            not grievance
            or grievance.incident_id != order.incident_id
            or (evidence.task_id != order.id and evidence.stage != "INTAKE")
        ):
            raise HTTPException(404, "Image unavailable")
        verification.authorize_incident(db, order.incident_id)
        mime = (evidence.assessment or {}).get("content_type")
        if mime not in {"image/png", "image/jpeg"}:
            raise HTTPException(404, "Image unavailable")
        return Response(
            verification.object_path(evidence.object_key).read_bytes(),
            media_type=mime,
            headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
        )
    except AccessDenied:
        raise HTTPException(403, "Department access required") from None
    except (OSError, coordination.WorkConflict):
        raise HTTPException(404, "Image unavailable") from None
