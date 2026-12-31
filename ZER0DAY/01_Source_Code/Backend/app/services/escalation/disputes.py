"""Internal handoff for authenticated, persisted citizen dispute feedback."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.escalation import Escalation, SlaAlert
from app.models.feedback import Feedback
from app.models.grievance import Grievance
from app.services.escalation.service import escalate_locked


def reopen_dispute(
    db: Session, grievance_id: UUID, feedback_id: UUID, now: datetime, correlation: str
):
    """The feedback service must authenticate the citizen before creating Feedback."""
    grievance = db.scalar(
        select(Grievance)
        .where(Grievance.id == grievance_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    feedback = db.get(Feedback, feedback_id)
    if (
        not grievance
        or not feedback
        or feedback.grievance_id != grievance_id
        or (feedback.decision != "DISPUTED")
    ):
        raise ValueError("Verified dispute required")
    trigger = f"dispute:{feedback.id}"
    if db.scalar(
        select(Escalation.id).where(
            Escalation.grievance_id == grievance_id, Escalation.trigger_key == trigger
        )
    ):
        return "REPLAY"
    if db.scalar(
        select(SlaAlert.id).where(
            SlaAlert.grievance_id == grievance_id,
            SlaAlert.trigger_key == f"routing:{trigger}",
        )
    ):
        return "ROUTING_REQUIRED"
    if grievance.status not in {"CLOSED", "RESOLVED", "AWAITING_CONFIRMATION"}:
        raise ValueError("Grievance is not awaiting resolution feedback")
    grievance.status = "REGISTERED"
    result = escalate_locked(
        db, grievance, trigger, "Citizen disputed resolution", now, correlation
    )
    if result not in {"ESCALATED", "REPLAY"}:
        grievance.status = "HUMAN_REVIEW"
    return result
