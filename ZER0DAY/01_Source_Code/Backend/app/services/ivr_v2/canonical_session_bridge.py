"""Controlled, IVR-only preparation for the unchanged confirmation service."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.conversation import ConversationSession
from app.models.identity import User
from app.models.policy import CategoryPolicy, Department, PolicyVersion
from app.schemas.auth import Principal
from app.schemas.intake import Draft
from app.services.intake.conversation import IntakeError
from app.services.policy.decision import required_missing


def prepare(db: Session, actor: Principal, call, state: dict, summary: str) -> ConversationSession:
    if call.citizen_id != actor.user_id or not actor.guest or call.session_id is not None and call.reviewed_revision == call.revision:
        raise IntakeError(403, "IVR_OWNER", "IVR session is not authorized.")
    user = db.get(User, actor.user_id)
    if not user or not user.active:
        raise IntakeError(403, "IVR_OWNER", "IVR session is not authorized.")
    if not state.get("location_verified"):
        raise IntakeError(422, "LOCATION_UNVERIFIED", "A verified locality and taluka are required.")
    policy = db.scalar(select(PolicyVersion).where(PolicyVersion.active.is_(True)))
    if not policy or policy.sequence != call.schema_version:
        raise IntakeError(409, "SCHEMA_CHANGED", "Intake rules changed. Review the complaint again.")
    draft = Draft.model_validate(state["draft"])
    if not all((draft.description, draft.locality, draft.taluka, draft.urgency, draft.category_id_suggestion)):
        raise IntakeError(422, "DRAFT_INCOMPLETE", "Required grievance information is missing.")
    category = db.scalar(select(CategoryPolicy).where(CategoryPolicy.version_id == policy.id, CategoryPolicy.category_id == draft.category_id_suggestion))
    if category is None or required_missing(category, draft):
        raise IntakeError(422, "DRAFT_INCOMPLETE", "Active category requirements are incomplete.")
    department = db.get(Department, category.responsible_department_id)
    allowed = {part.strip().casefold() for part in department.jurisdiction_mapping.partition(":")[-1].split(";")} if department else set()
    if draft.taluka.casefold() not in allowed:
        raise IntakeError(422, "JURISDICTION_UNVERIFIED", "Location is outside the configured jurisdiction.")
    # No attachments are accepted by v2. Sensitive categories remain subject to
    # the existing registration policy gate and human review; never auto-close.
    if draft.attachments:
        raise IntakeError(422, "ATTACHMENT_UNSUPPORTED", "Voice attachments are not supported.")
    row = ConversationSession(
        citizen_id=actor.user_id,
        channel="ivr",
        language=state["language"],
        draft={"draft": draft.model_dump(mode="json"), "missing_fields": [], "ready_to_confirm": True, "assistant_message": summary},
        schema_version=policy.sequence,
        revision=call.revision,
    )
    db.add(row)
    db.flush()
    return row
