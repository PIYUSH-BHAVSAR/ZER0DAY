"""Separate Sarvam IVR v2 webhook. V1 remains untouched."""

import hashlib
import hmac
import json
import logging
import time
from uuid import uuid4

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.channels.ivr import YES, _credential
from app.api.dependencies import engine
from app.api.intake import IntakeRoute
from app.core.auth import Identity
from app.models.ivr_v2 import VoiceCall, VoiceTurn
from app.schemas.auth import Principal
from app.schemas.intake import Confirmation
from app.schemas.ivr_v2 import IVRReply, IVRRequest
from app.services.identity import principal
from app.services.intake.conversation import IntakeError, confirm
from app.services.ivr_v2.canonical_session_bridge import prepare
from app.services.ivr_v2.conversation import empty_state, turn

router = APIRouter(prefix="/channels/ivr/v2", tags=["Sarvam IVR v2"], route_class=IntakeRoute)
logger = logging.getLogger(__name__)


def _hash(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _summary(state: dict, category: str) -> str:
    draft = state["draft"]
    language = state["language"]
    labels = {
        "en": ("Problem", "Suggested category", "Area", "Taluka", "Duration", "Urgency", "People affected", "Say yes to submit, or tell me what to correct."),
        "hi": ("समस्या", "सुझाई गई श्रेणी", "इलाका", "तालुका", "अवधि", "तात्कालिकता", "प्रभावित लोग", "दर्ज करने के लिए हाँ कहें, या सुधार बताएं।"),
        "mr": ("समस्या", "सुचवलेली श्रेणी", "परिसर", "तालुका", "कालावधी", "तातडी", "प्रभावित लोक", "नोंदणीसाठी हो म्हणा, किंवा दुरुस्ती सांगा."),
    }[language]
    values = (draft["description"], category, draft["locality"], draft["taluka"], draft["duration"], draft["urgency"], draft["affected_population"])
    parts = [f"{label}: {value}." for label, value in zip(labels, values) if value]
    for key, value in draft["custom_fields"].items():
        if isinstance(value, (str, int, float, bool)):
            parts.append(f"{key}: {value}.")
    parts.append(labels[-1])
    return " ".join(parts)


def _registered(call: VoiceCall, language: str) -> IVRReply:
    template = {"en": "Your grievance is registered. Reference {reference}.", "hi": "आपकी शिकायत दर्ज हो गई है। संदर्भ {reference}।", "mr": "तुमची तक्रार नोंदवली आहे. संदर्भ {reference}."}[language]
    return IVRReply(session_id=call.interaction_key, reply=template.format(reference=call.reference), language=language, status=call.outcome or "registered", ready_to_confirm=False, reference=call.reference)


def _handle(call: VoiceCall, actor: Principal, body: IVRRequest, cid: str) -> IVRReply:
    if call.reference:
        return _registered(call, body.language)
    answer = body.message.strip().casefold().strip(" .!?।")
    if call.session_id and call.reviewed_revision == call.revision and answer in YES[body.language]:
        with Session(engine()) as db:
            receipt = confirm(db, actor, str(call.session_id), Confirmation(revision=call.reviewed_revision, schema_version=call.reviewed_schema_version, client_submission_id=call.submission_id, confirmed=True), cid, channel="ivr")
        call.reference = receipt.reference
        call.outcome = "human_review" if receipt.status == "HUMAN_REVIEW" else "registered"
        return _registered(call, body.language)
    with Session(engine()) as db:
        state = dict(call.state)
        state, reply, ready, version = turn(db, state, body.message, body.language, cid)
    call.revision += 1
    call.state = state
    call.schema_version = version
    call.reviewed_revision = None
    call.reviewed_schema_version = None
    if ready:
        from app.models.policy import CategoryPolicy, PolicyVersion
        with Session(engine()) as db:
            policy = db.scalar(select(PolicyVersion).where(PolicyVersion.active.is_(True)))
            category = db.scalar(select(CategoryPolicy).where(CategoryPolicy.version_id == policy.id, CategoryPolicy.category_id == state["draft"]["category_id_suggestion"]))
            name = f"{category.category}, {category.subcategory} ({category.category_id})" if category else state["draft"]["category_id_suggestion"]
        summary = _summary(state, name)
        with Session(engine()) as db, db.begin():
            canonical = prepare(db, actor, call, state, summary)
            canonical_id = canonical.id
        call.session_id = canonical_id
        call.reviewed_revision = call.revision
        call.reviewed_schema_version = version
        return IVRReply(session_id=call.interaction_key, reply=summary, language=body.language, status="awaiting_confirmation", ready_to_confirm=True, reference=None)
    return IVRReply(session_id=call.interaction_key, reply=reply, language=body.language, status="collecting_details", ready_to_confirm=False, reference=None)


@router.post("/webhook", response_model=IVRReply)
def webhook(body: IVRRequest, request: Request):
    _credential(request)
    started = time.perf_counter()
    key, caller = _hash(body.interaction_id), _hash(body.caller_id)
    digest = _hash(json.dumps(body.model_dump(), sort_keys=True, ensure_ascii=False))
    cid = request.state.correlation_id
    try:
        with Session(engine()) as db, db.begin():
            actor = principal(db, Identity(subject="ivr:v2:" + key, guest=True))
            db.execute(insert(VoiceCall).values(interaction_key=key, caller_key=caller, citizen_id=actor.user_id, state=empty_state(body.language), revision=0, schema_version=1, submission_id=uuid4()).on_conflict_do_nothing(index_elements=["interaction_key"]))
        with Session(engine()) as db, db.begin():
            call = db.scalar(select(VoiceCall).where(VoiceCall.interaction_key == key).with_for_update())
            if not call or not hmac.compare_digest(call.caller_key, caller) or call.citizen_id != actor.user_id:
                raise IntakeError(403, "CALL_MISMATCH", "Call identity mismatch.")
            previous = db.scalar(select(VoiceTurn).where(VoiceTurn.interaction_key == key, VoiceTurn.message_id == body.message_id))
            if previous:
                if previous.request_hash != digest:
                    raise IntakeError(409, "IDEMPOTENCY_CONFLICT", "Message ID was reused.")
                return IVRReply.model_validate(previous.response)
            result = _handle(call, actor, body, cid)
            db.add(VoiceTurn(interaction_key=key, message_id=body.message_id, request_hash=digest, response=result.model_dump()))
            logger.info("ivr_v2_turn correlation_id=%s latency_ms=%d status=%s", cid, int((time.perf_counter()-started)*1000), result.status)
            return result
    except IntakeError:
        raise
    except (SQLAlchemyError, OSError, RuntimeError) as error:
        logger.error("ivr_v2_failure correlation_id=%s exception=%s", cid, type(error).__name__)
        reply = {"en": "Please try again.", "hi": "कृपया फिर कोशिश करें।", "mr": "कृपया पुन्हा प्रयत्न करा."}[body.language]
        return JSONResponse(IVRReply(session_id="", reply=reply, language=body.language, status="error", ready_to_confirm=False, reference=None).model_dump(), status_code=503)
