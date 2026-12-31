"""Explainable SLA risk estimates from resolved history and current work."""

from dataclasses import dataclass
from datetime import datetime
from statistics import median

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.escalation import Escalation
from app.models.grievance import Grievance
from app.models.history import HistoricalGrievance
from app.models.work_order import WorkOrder


class SlaRules(BaseModel):
    model_config = ConfigDict(extra="forbid")
    minimum_samples: int = Field(default=5, ge=2, le=1000)
    warning_fraction: float = Field(default=0.7, gt=0, lt=1)
    escalation_hours: tuple[int, int] = (24, 24)
    workload_threshold: int = Field(default=20, ge=1)

    def hours(self):
        if any(h < 1 or h > 720 for h in self.escalation_hours):
            raise ValueError("Escalation hours must be between 1 and 720")
        return self.escalation_hours


@dataclass(frozen=True)
class Risk:
    level: str
    score: float
    reasons: list[str]
    historical_days: float | None
    samples: int
    scope: str


def predict(db: Session, grievance: Grievance, now: datetime, rules: SlaRules) -> Risk:
    from app.models.policy import CategoryPolicy

    category = db.get(CategoryPolicy, (grievance.version_id, grievance.category_id))
    department = category.responsible_department_id if category else None
    base = select(
        HistoricalGrievance.submission_date, HistoricalGrievance.resolution_date
    ).where(
        HistoricalGrievance.resolution_date.is_not(None),
        func.lower(HistoricalGrievance.status).in_(("resolved", "closed")),
        HistoricalGrievance.resolution_date >= HistoricalGrievance.submission_date,
        HistoricalGrievance.sensitive.is_(False),
        HistoricalGrievance.identity_hiding.is_(False),
    )
    durations, scope = [], "unavailable"
    for name, query in (
        (
            "category",
            base.where(HistoricalGrievance.category_id == grievance.category_id),
        ),
        ("department", base.where(HistoricalGrievance.department_id == department)),
        ("all", base),
    ):
        values = [
            (end - start).days for start, end in db.execute(query) if end >= start
        ]
        if len(values) >= rules.minimum_samples:
            durations, scope = values, name
            break
    typical = float(median(durations)) if durations else None
    total = max(1.0, (grievance.due_at - grievance.submitted_at).total_seconds())
    # After escalation use the current deadline for urgency, and original age for history.
    remaining = (grievance.due_at - now).total_seconds()
    stage_start = grievance.submitted_at
    if grievance.escalation_level:
        last = db.scalar(
            select(Escalation.created_at)
            .where(Escalation.grievance_id == grievance.id)
            .order_by(Escalation.created_at.desc())
            .limit(1)
        )
        if last:
            stage_start = last
    stage_budget = max(1.0, (grievance.due_at - stage_start).total_seconds())
    fraction = max(0.0, (now - stage_start).total_seconds()) / stage_budget
    reasons = []
    if remaining <= 0:
        return Risk(
            "BREACHED", 1.0, ["Current deadline missed"], typical, len(durations), scope
        )
    if fraction >= rules.warning_fraction:
        reasons.append("Most of the current time budget has elapsed")
    if typical is not None and typical * 86400 > total:
        reasons.append("Historical median exceeds the current time budget")
    blocked = (
        db.scalar(
            select(WorkOrder.id)
            .where(
                WorkOrder.incident_id == grievance.incident_id,
                WorkOrder.status == "BLOCKED",
            )
            .limit(1)
        )
        if grievance.incident_id
        else None
    )
    if blocked:
        reasons.append("Incident has blocked work")
    workload = (
        db.scalar(
            select(func.count())
            .select_from(WorkOrder)
            .where(
                WorkOrder.department_id == department,
                WorkOrder.status.in_(
                    ("READY", "IN_PROGRESS", "BLOCKED", "EVIDENCE_REVIEW")
                ),
            )
        )
        if department
        else 0
    )
    overloaded = workload >= rules.workload_threshold
    if overloaded:
        reasons.append("Department workload exceeds the configured threshold")
    score = min(
        0.99,
        max(
            0.0,
            fraction * 0.65
            + (0.2 if typical is not None and typical * 86400 > total else 0)
            + (0.15 if blocked else 0)
            + (0.1 if overloaded else 0),
        ),
    )
    level = (
        "HIGH"
        if reasons and (fraction >= rules.warning_fraction or score >= 0.7)
        else ("MEDIUM" if reasons or score >= 0.4 else "LOW")
    )
    if typical is None:
        reasons.append("Insufficient resolved history for a reliable estimate")
    return Risk(level, round(score, 3), reasons, typical, len(durations), scope)
