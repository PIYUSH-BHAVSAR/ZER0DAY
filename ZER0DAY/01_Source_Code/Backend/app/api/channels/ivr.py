"""Sarvam Voice Agents HTTP Tool boundary. Speech stays with Sarvam."""

import hashlib
import hmac
import json
import logging
import re
import traceback
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import field_validator
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.dependencies import engine
from app.api.intake import IntakeRoute
from app.core.auth import Identity
from app.core.config import settings
from app.models.ivr import IVRCall, IVRTurn
from app.models.policy import CategoryPolicy, PolicyVersion
from app.schemas.common import Contract, Id, Language, Text
from app.schemas.intake import ChannelMessage, Confirmation, SessionView
from app.services.identity import principal
from app.services.intake.conversation import IntakeError, confirm, receive, resume

router = APIRouter(prefix="/channels/ivr", tags=["Sarvam IVR"], route_class=IntakeRoute)
logger = logging.getLogger(__name__)


def _log_unavailable(error: Exception, correlation_id: str, stage: str) -> None:
    # Frame names and line numbers identify the failure without logging arguments,
    # SQL parameters, caller metadata, message text, or provider credentials.
    frames = traceback.extract_tb(error.__traceback__)
    path = [f"{frame.name}:{frame.lineno}" for frame in frames[-5:]]
    description = (
        error.code
        if isinstance(error, IntakeError) and re.fullmatch(r"[A-Z_]{1,64}", error.code)
        else "database operation failed"
        if isinstance(error, SQLAlchemyError)
        else "operating system operation failed"
        if isinstance(error, OSError)
        else "runtime operation failed"
    )
    logger.error(
        "ivr_unavailable correlation_id=%s stage=%s exception=%s description=%s frames=%s",
        correlation_id,
        stage,
        type(error).__name__,
        description,
        ",".join(path),
    )


class IVRRequest(Contract):
    interaction_id: Id
    caller_id: Text
    message_id: Id
    message: Text
    language: Language

    @field_validator("language", mode="before")
    @classmethod
    def normalize_language(cls, value):
        if isinstance(value, str):
            value = value.strip().lower()
            if value in {"mr-in", "hi-in", "en-in"}:
                return value[:2]
        return value


class IVRReply(Contract):
    session_id: str
    reply: str
    language: Language
    status: Literal["collecting_details", "awaiting_confirmation", "registered", "human_review", "error"]
    ready_to_confirm: bool
    reference: str | None


YES = {
    "en": {"yes", "yes i confirm", "yes confirm", "i confirm"},
    "hi": {"हाँ", "हां", "हाँ पुष्टि करता हूँ", "हां पुष्टि करता हूं"},
    "mr": {"हो", "होय", "हो मी पुष्टी करतो", "हो मी पुष्टी करते"},
}
LABELS = {
    "en": ("Suggested category", "Problem", "Area", "Taluka", "Duration", "Urgency", "Severity", "People affected", "Say yes to submit, or tell me what to correct."),
    "hi": ("सुझाई गई श्रेणी", "समस्या", "इलाका", "तालुका", "अवधि", "तात्कालिकता", "गंभीरता", "प्रभावित लोग", "दर्ज करने के लिए हाँ कहें, या सुधार बताएं।"),
    "mr": ("सुचवलेली श्रेणी", "समस्या", "परिसर", "तालुका", "कालावधी", "तातडी", "गंभीरता", "प्रभावित लोक", "नोंदणीसाठी हो म्हणा, किंवा दुरुस्ती सांगा."),
}
REGISTERED = {
    "en": "Your grievance was registered. Reference: {reference}.",
    "hi": "आपकी शिकायत दर्ज हो गई है। संदर्भ क्रमांक: {reference}।",
    "mr": "तुमची तक्रार नोंदवली आहे. संदर्भ क्रमांक: {reference}.",
}
ERROR = {
    "en": "I could not save that response. Please try again.",
    "hi": "जवाब सुरक्षित नहीं हो पाया। कृपया दोबारा कोशिश करें।",
    "mr": "उत्तर जतन करता आले नाही. कृपया पुन्हा प्रयत्न करा.",
}


def _credential(request: Request):
    secret = settings.sarvam_ivr_api_token.get_secret_value()
    if not secret:
        raise IntakeError(404, "CHANNEL_UNAVAILABLE", "IVR is not configured.")
    header = request.headers.get("authorization", "")
    scheme, separator, supplied = header.partition(" ")
    if (
        not separator
        or scheme.lower() != "bearer"
        or len(supplied) > 4096
        or not hmac.compare_digest(supplied, secret)
    ):
        raise IntakeError(401, "INVALID_IVR_TOKEN", "IVR authorization failed.")


def _key(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _summary(db: Session, draft: SessionView, language: Language) -> str:
    facts = draft.draft
    labels = LABELS[language]
    category = facts.category_id_suggestion
    if category:
        policy = db.scalar(select(PolicyVersion).where(PolicyVersion.active.is_(True)))
        if policy:
            row = db.scalar(
                select(CategoryPolicy).where(
                    CategoryPolicy.version_id == policy.id,
                    CategoryPolicy.category_id == category,
                )
            )
            if row:
                category = f"{row.category}, {row.subcategory} ({category})"
    values = (
        category,
        facts.description,
        facts.locality,
        facts.taluka,
        facts.duration,
        facts.urgency,
        facts.severity,
        facts.affected_population,
    )
    parts = [f"{label}: {value}." for label, value in zip(labels, values) if value]
    for name, value in facts.custom_fields.items():
        if isinstance(value, (str, int, float, bool)) and value is not None:
            parts.append(f"{name}: {value}.")
    if facts.attachments:
        parts.append(f"Attachments: {len(facts.attachments)}.")
    parts.append(labels[-1])
    return " ".join(parts)


def _receipt_reply(session_id, language, receipt):
    return IVRReply(
        session_id=session_id,
        reply=REGISTERED[language].format(reference=receipt.reference),
        language=language,
        status="human_review" if receipt.status == "HUMAN_REVIEW" else "registered",
        ready_to_confirm=False,
        reference=receipt.reference,
    )


def _process(db: Session, actor, call: IVRCall, body: IVRRequest, correlation_id: str):
    if call.reference:
        return IVRReply(
            session_id=str(call.session_id),
            reply=REGISTERED[body.language].format(reference=call.reference),
            language=body.language,
            status=call.outcome or "registered",
            ready_to_confirm=False,
            reference=call.reference,
        )
    normalized = body.message.strip().casefold().strip(" .!?।")
    if call.session_id and call.review_revision and normalized in YES[body.language]:
        current = resume(db, actor, str(call.session_id), correlation_id, channel="ivr")
        db.commit()
        if (
            not current.ready_to_confirm
            or current.revision != call.review_revision
            or current.schema_version != call.review_schema_version
        ):
            raise IntakeError(409, "STALE_DRAFT", "The complaint changed. Review it again.")
        receipt = confirm(
            db,
            actor,
            str(call.session_id),
            Confirmation(
                revision=call.review_revision,
                schema_version=call.review_schema_version,
                client_submission_id=call.submission_id,
                confirmed=True,
            ),
            correlation_id,
            channel="ivr",
        )
        result = _receipt_reply(str(call.session_id), body.language, receipt)
        return result
    incoming = ChannelMessage(
        session_id=str(call.session_id) if call.session_id else None,
        message_id=body.message_id,
        channel="ivr",
        language=body.language,
        text=body.message,
        attachments=[],
    )
    draft = receive(db, actor, incoming, correlation_id)
    if draft.ready_to_confirm:
        return IVRReply(
            session_id=draft.session_id,
            reply=_summary(db, draft, body.language),
            language=body.language,
            status="awaiting_confirmation",
            ready_to_confirm=True,
            reference=None,
        )
    return IVRReply(
        session_id=draft.session_id,
        reply=draft.assistant_message,
        language=body.language,
        status="collecting_details",
        ready_to_confirm=False,
        reference=None,
    )


@router.post("/webhook", response_model=IVRReply)
def webhook(body: IVRRequest, request: Request):
    _credential(request)
    interaction_key = _key(body.interaction_id)
    caller_key = _key(body.caller_id)
    request_hash = _key(json.dumps(body.model_dump(), sort_keys=True, ensure_ascii=False))
    correlation_id = request.state.correlation_id
    stage = "caller_identity_creation"
    try:
        # Each call owns an isolated guest identity. Caller ID never unlocks old calls.
        with Session(engine()) as db, db.begin():
            actor = principal(db, Identity(subject="ivr:call:" + interaction_key, guest=True))
            db.execute(
                insert(IVRCall)
                .values(
                    interaction_key=interaction_key,
                    caller_key=caller_key,
                    citizen_id=actor.user_id,
                    submission_id=uuid4(),
                )
                .on_conflict_do_nothing(index_elements=["interaction_key"])
            )

        # Lock the call row across service calls; separate sessions let the canonical
        # services retain their own transaction boundaries unchanged.
        stage = "ivr_session_mapping"
        with Session(engine()) as lock_db, lock_db.begin():
            call = lock_db.scalar(
                select(IVRCall)
                .where(IVRCall.interaction_key == interaction_key)
                .with_for_update()
            )
            if call.caller_key != caller_key or call.citizen_id != actor.user_id:
                raise IntakeError(403, "CALL_MISMATCH", "Call identity mismatch.")
            prior = lock_db.scalar(
                select(IVRTurn).where(
                    IVRTurn.interaction_key == interaction_key,
                    IVRTurn.message_id == body.message_id,
                )
            )
            if prior:
                if prior.request_hash != request_hash:
                    raise IntakeError(409, "IDEMPOTENCY_CONFLICT", "Message ID was reused.")
                return IVRReply.model_validate(prior.response)
            stage = "intake_processing"
            with Session(engine()) as service_db:
                result = _process(service_db, actor, call, body, correlation_id)
            stage = "ivr_database_persistence"
            call.session_id = UUID(result.session_id)
            call.review_revision = None
            call.review_schema_version = None
            if result.ready_to_confirm:
                with Session(engine()) as read_db:
                    state = resume(read_db, actor, result.session_id, correlation_id, channel="ivr")
                call.review_revision = state.revision
                call.review_schema_version = state.schema_version
            if result.reference:
                call.reference = result.reference
                call.outcome = result.status
            lock_db.add(
                IVRTurn(
                    interaction_key=interaction_key,
                    message_id=body.message_id,
                    request_hash=request_hash,
                    response=result.model_dump(),
                )
            )
            stage = "transaction_commit"
            return result
    except IntakeError as exc:
        if exc.status in {401, 403, 404, 409, 422}:
            raise
        _log_unavailable(exc, correlation_id, stage)
        return JSONResponse(
            IVRReply(
                session_id="",
                reply=ERROR[body.language],
                language=body.language,
                status="error",
                ready_to_confirm=False,
                reference=None,
            ).model_dump(),
            status_code=exc.status,
        )
    except (SQLAlchemyError, OSError, RuntimeError) as exc:
        _log_unavailable(exc, correlation_id, stage)
        return JSONResponse(
            IVRReply(
                session_id="",
                reply=ERROR[body.language],
                language=body.language,
                status="error",
                ready_to_confirm=False,
                reference=None,
            ).model_dump(),
            status_code=503,
        )
