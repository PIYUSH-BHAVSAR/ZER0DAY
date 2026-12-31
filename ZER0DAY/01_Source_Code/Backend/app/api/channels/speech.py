"""Speech routes; disabled outside explicit loopback development testing."""

import asyncio
import os
import time
from base64 import b64decode
from collections import defaultdict, deque
from ipaddress import ip_address

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel

from app.core.config import settings
from app.integrations.channels.speech import local_speech as sarvam
from app.integrations.channels.speech import sarvam as fallback
from app.integrations.channels.speech.local_speech import LANGUAGES, SpeechError

router = APIRouter(prefix="/speech", tags=["speech"], include_in_schema=False)
MAX_AUDIO_BYTES = 3_000_000
_calls: dict[str, deque[float]] = defaultdict(deque)
_origins = {"http://localhost:5173", "http://127.0.0.1:5173"}


def _loopback(value: str | None) -> bool:
    try:
        return ip_address(value or "").is_loopback
    except ValueError:
        return False


def _authorize(request: Request) -> None:
    # Replace this gate with core guest authorization before public deployment.
    server = request.scope.get("server")
    if (
        settings.app_env != "development"
        or os.getenv("SPEECH_LOCAL_DEV_ENABLED") != "true"
        or not server
        or not _loopback(server[0])
        or not request.client
        or not _loopback(request.client.host)
        or (
            request.headers.get("origin") not in _origins
            and request.headers.get("origin") is not None
        )
    ):
        raise HTTPException(403, detail="SPEECH_UNAUTHORIZED")
    now = time.monotonic()
    calls = _calls[request.client.host]
    while calls and now - calls[0] >= 60:
        calls.popleft()
    if len(calls) >= 6:
        raise HTTPException(429, detail="SPEECH_RATE_LIMIT")
    calls.append(now)


def _provider_error(error: SpeechError) -> HTTPException:
    return HTTPException(error.status, detail=error.code)


@router.post("/transcribe")
async def transcribe(request: Request) -> dict[str, str]:
    _authorize(request)
    language = request.headers.get("x-language-code", "")
    mime = request.headers.get("content-type", "").split(";", 1)[0].lower()
    try:
        duration = float(request.headers.get("x-audio-duration-seconds", ""))
    except ValueError as exc:
        raise HTTPException(422, detail="INVALID_DURATION") from exc
    if language not in LANGUAGES:
        raise HTTPException(422, detail="INVALID_LANGUAGE")
    if mime not in {"audio/webm", "audio/mp4", "audio/wav", "audio/ogg"}:
        raise HTTPException(415, detail="UNSUPPORTED_AUDIO")
    if not 0 < duration <= 30:
        raise HTTPException(422, detail="INVALID_DURATION")
    if request.headers.get("content-length"):
        try:
            declared_size = int(request.headers["content-length"])
        except ValueError as exc:
            raise HTTPException(400, detail="INVALID_AUDIO_SIZE") from exc
        if declared_size > MAX_AUDIO_BYTES:
            raise HTTPException(413, detail="AUDIO_TOO_LARGE")
    audio = bytearray()
    async for chunk in request.stream():
        audio.extend(chunk)
        if len(audio) > MAX_AUDIO_BYTES:
            raise HTTPException(413, detail="AUDIO_TOO_LARGE")
    if not audio:
        raise HTTPException(422, detail="EMPTY_AUDIO")
    try:
        transcript, detected = await sarvam.transcribe(bytes(audio), mime, language)
    except SpeechError as exc:
        if (
            exc.code not in {"SPEECH_NETWORK_ERROR", "SPEECH_PROVIDER_ERROR"}
            or mime not in fallback.AUDIO_NAMES
        ):
            raise _provider_error(exc) from exc
        try:
            transcript = await asyncio.to_thread(
                fallback.transcribe, bytes(audio), mime, language[:2]
            )
            detected = language
        except fallback.SpeechUnavailable:
            raise _provider_error(exc) from exc
    return {"transcript": transcript, "language_code": detected}


class SynthesisRequest(BaseModel):
    text: str
    language_code: str


@router.post("/synthesize")
async def synthesize(payload: SynthesisRequest, request: Request) -> Response:
    _authorize(request)
    if payload.language_code not in LANGUAGES:
        raise HTTPException(422, detail="INVALID_LANGUAGE")
    if not payload.text.strip() or len(payload.text) > 2500:
        raise HTTPException(422, detail="INVALID_TEXT")
    try:
        audio = await sarvam.synthesize(payload.text, payload.language_code)
    except SpeechError as exc:
        if exc.code not in {"SPEECH_NETWORK_ERROR", "SPEECH_PROVIDER_ERROR"}:
            raise _provider_error(exc) from exc
        try:
            encoded = await asyncio.to_thread(
                fallback.synthesize, payload.text, payload.language_code[:2]
            )
            audio = b64decode(encoded, validate=True)
        except (fallback.SpeechUnavailable, ValueError):
            raise _provider_error(exc) from exc
    return Response(
        audio, media_type="audio/wav", headers={"Cache-Control": "no-store"}
    )
