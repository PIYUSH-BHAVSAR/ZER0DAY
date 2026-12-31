"""Scoped SLA inspection and development-only simulated clock."""

from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import current_user, session
from app.core.permissions import has_role
from app.models.grievance import Grievance
from app.models.policy import CategoryPolicy, PolicyVersion
from app.schemas.auth import Principal
from app.services.escalation.service import _rules, utc_now
from app.services.sla import demo_clock
from app.services.sla.prediction import predict

router = APIRouter(tags=["SLA"])


class RiskView(BaseModel):
    level: str
    score: float
    reasons: list[str]
    historical_days: float | None
    samples: int
    scope: str


class ClockAdvance(BaseModel):
    model_config = ConfigDict(extra="forbid")
    grievance_ids: list[UUID] = Field(min_length=1, max_length=50)
    hours: int = Field(ge=1, le=720)


class ClockResult(BaseModel):
    offset_hours: int
    effective_time: str
    results: dict[str, int]


@router.get("/grievances/{grievance_id}/sla", response_model=RiskView)
def risk(
    grievance_id: UUID,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    grievance = db.get(Grievance, grievance_id)
    if not grievance:
        raise HTTPException(404, "Grievance unavailable")
    category = db.get(CategoryPolicy, (grievance.version_id, grievance.category_id))
    active = db.scalar(select(PolicyVersion.id).where(PolicyVersion.active.is_(True)))
    current = (
        db.get(CategoryPolicy, (active, grievance.category_id)) if active else None
    )
    if (
        not category
        or not current
        or any(c.sensitive or c.identity_hiding for c in (category, current))
        or not any(
            has_role(actor, role, current.responsible_department_id)
            for role in ("officer", "supervisor", "senior_officer")
        )
    ):
        raise HTTPException(403, "Department access required")
    result = predict(db, grievance, utc_now(), _rules(db, grievance))
    return RiskView(**vars(result))


@router.post("/demo/clock/advance", response_model=ClockResult)
def advance(
    body: ClockAdvance,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
):
    if not has_role(actor, "super_admin"):
        raise HTTPException(403, "Super administrator access required")
    try:
        result = demo_clock.advance(db, body.grievance_ids, body.hours, str(uuid4()))
        result["effective_time"] = result["effective_time"].isoformat()
        db.commit()
        return result
    except PermissionError:
        db.rollback()
        raise HTTPException(403, "Demo clock disabled") from None
    except ValueError as error:
        db.rollback()
        raise HTTPException(422, str(error)) from None
