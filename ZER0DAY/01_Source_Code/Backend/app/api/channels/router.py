"""Authenticated development callbacks for normalized citizen channel events."""

from base64 import b64decode
from hashlib import sha256
from typing import Literal

from fastapi import APIRouter, Depends, Request
from pydantic import Field, model_validator
from sqlalchemy.orm import Session

from app.api.channels.ivr import router as ivr_router
from app.api.channels.ivr_v2 import router as ivr_v2_router
from app.api.channels.speech import router as speech_router
from app.api.dependencies import current_user, session
from app.api.intake import IntakeRoute
from app.core.config import settings
from app.integrations.channels.speech import sarvam
from app.schemas.auth import AuthError, Principal
from app.schemas.common import Contract, Id, Language, Text
from app.schemas.intake import ChannelMessage, Confirmation, Receipt, SessionView
from app.services.intake.conversation import (
    IntakeError,
    confirm,
    receive,
    replay,
    resume,
)

Channel = Literal["ivr", "whatsapp"]


def development_simulator():
    if settings.app_env != "development" or not settings.channel_simulators_enabled:
        raise IntakeError(404, "CHANNEL_UNAVAILABLE", "Channel simulator is disabled.")


simulator = APIRouter(
    prefix="/channels/simulate",
    tags=["channel simulators"],
    route_class=IntakeRoute,
    dependencies=[Depends(development_simulator)],
    responses={code: {"model": AuthError} for code in (401, 403, 404, 409, 422, 503)},
)


class Turn(Contract):
    session_id: Id | None = None
    message_id: Id
    language: Language = "en"
    text: Text | None = None
    audio_base64: str | None = Field(default=None, min_length=4, max_length=2_800_000)
    audio_type: Literal["audio/wav", "audio/ogg", "audio/mpeg"] | None = None
    attachments: list[Id] = Field(default_factory=list, max_length=5)
    speak_reply: bool = False

    @model_validator(mode="after")
    def check_content(self):
        if (
            bool(self.audio_base64) != bool(self.audio_type)
            or self.audio_base64
            and self.text
        ):
            raise ValueError("Send either text or audio with its media type.")
        if not (self.text or self.audio_base64 or self.attachments):
            raise ValueError("Supply text, audio, or a staged attachment.")
        return self


class SimulatedTurn(Contract):
    draft: SessionView
    audio_base64: str | None = None
    speech_status: Literal["not_requested", "generated", "unavailable"]


@simulator.post("/{channel}/webhook")
def turn(
    channel: Channel,
    body: Turn,
    request: Request,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> SimulatedTurn:
    message = ChannelMessage(
        session_id=body.session_id,
        message_id=body.message_id,
        channel=channel,
        language=body.language,
        text=body.text or ("[audio]" if body.audio_base64 else None),
        attachments=body.attachments,
    )
    digest = None
    draft = None
    if body.audio_base64 and body.audio_type:
        try:
            audio = b64decode(body.audio_base64, validate=True)
        except ValueError:
            raise IntakeError(422, "INVALID_AUDIO", "Invalid base64 audio.") from None
        digest = sha256(body.audio_type.encode() + audio).hexdigest()
        with db.begin():
            draft = replay(
                db, actor, message, request.state.correlation_id, audio_digest=digest
            )
        if draft is None:
            try:
                message.text = sarvam.transcribe(audio, body.audio_type, body.language)
            except sarvam.SpeechUnavailable:
                raise IntakeError(
                    503, "SPEECH_UNAVAILABLE", "Send a transcript or retry."
                ) from None
    if draft is None:
        draft = receive(
            db,
            actor,
            message,
            request.state.correlation_id,
            simulated=True,
            audio_digest=digest,
        )
    if not body.speak_reply:
        return SimulatedTurn(draft=draft, speech_status="not_requested")
    try:
        audio_reply = sarvam.synthesize(draft.assistant_message, body.language)
    except sarvam.SpeechUnavailable:
        return SimulatedTurn(draft=draft, speech_status="unavailable")
    return SimulatedTurn(
        draft=draft, audio_base64=audio_reply, speech_status="generated"
    )


@simulator.get("/{channel}/sessions/{id}")
def read_session(
    channel: Channel,
    id: str,
    request: Request,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> SessionView:
    return resume(db, actor, id, request.state.correlation_id, channel=channel)


@simulator.post("/{channel}/sessions/{id}/confirm")
def confirm_session(
    channel: Channel,
    id: str,
    body: Confirmation,
    request: Request,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> Receipt:
    return confirm(db, actor, id, body, request.state.correlation_id, channel=channel)


router = APIRouter()
router.include_router(simulator)
router.include_router(speech_router)
router.include_router(ivr_router)
router.include_router(ivr_v2_router)
