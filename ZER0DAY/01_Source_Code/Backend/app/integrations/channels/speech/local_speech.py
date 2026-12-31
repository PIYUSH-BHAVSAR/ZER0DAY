"""Small, server-only Sarvam REST adapter. Provider details never reach clients."""

import base64
import binascii
import os

import httpx

from app.core.config import settings

LANGUAGES = frozenset({"en-IN", "hi-IN", "mr-IN"})
BASE = "https://api.sarvam.ai"


class SpeechError(Exception):
    def __init__(self, code: str, status: int):
        self.code = code
        self.status = status
        super().__init__(code)


def _key() -> str:
    key = os.getenv(
        "SARVAM_API_KEY", settings.sarvam_api_key.get_secret_value()
    ).strip()
    if not key:
        raise SpeechError("SPEECH_NOT_CONFIGURED", 503)
    return key


def _check(response: httpx.Response) -> None:
    if response.status_code in (401, 403):
        raise SpeechError("SPEECH_CREDENTIALS", 503)
    if response.status_code in (402, 429):
        raise SpeechError("SPEECH_LIMIT", 429)
    if response.status_code == 415:
        raise SpeechError("UNSUPPORTED_AUDIO", 415)
    if response.status_code >= 400:
        raise SpeechError("SPEECH_PROVIDER_ERROR", 502)


async def _post(path: str, **kwargs) -> httpx.Response:
    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(30.0, connect=5.0)
        ) as client:
            response = await client.post(
                BASE + path,
                headers={"api-subscription-key": _key()},
                **kwargs,
            )
    except httpx.RequestError as exc:
        raise SpeechError("SPEECH_NETWORK_ERROR", 502) from exc
    _check(response)
    return response


def _json(response: httpx.Response) -> dict:
    try:
        data = response.json()
    except ValueError as exc:
        raise SpeechError("SPEECH_PROVIDER_ERROR", 502) from exc
    if not isinstance(data, dict):
        raise SpeechError("SPEECH_PROVIDER_ERROR", 502)
    return data


async def transcribe(audio: bytes, mime: str, language_code: str) -> tuple[str, str]:
    if language_code not in LANGUAGES:
        raise SpeechError("INVALID_LANGUAGE", 422)
    extension = {
        "audio/webm": "webm",
        "audio/mp4": "mp4",
        "audio/wav": "wav",
        "audio/ogg": "ogg",
    }[mime]
    response = await _post(
        "/speech-to-text",
        files={"file": ("recording." + extension, audio, mime)},
        data={
            "model": "saaras:v4",
            "mode": "transcribe",
            "language_code": language_code,
        },
    )
    data = _json(response)
    transcript = data.get("transcript")
    detected = data.get("language_code")
    if not isinstance(transcript, str) or not transcript.strip():
        raise SpeechError("EMPTY_TRANSCRIPT", 422)
    if detected not in LANGUAGES:
        raise SpeechError("UNSUPPORTED_LANGUAGE", 422)
    return transcript.strip(), detected


async def synthesize(text: str, language_code: str) -> bytes:
    if language_code not in LANGUAGES:
        raise SpeechError("INVALID_LANGUAGE", 422)
    if not text.strip() or len(text) > 2500:
        raise SpeechError("INVALID_TEXT", 422)
    response = await _post(
        "/text-to-speech",
        json={
            "text": text,
            "language_code": language_code,
            "model": "bulbul:v4-flash",
            "output_audio_codec": "wav",
        },
    )
    audios = _json(response).get("audios")
    if (
        not isinstance(audios, list)
        or len(audios) != 1
        or not isinstance(audios[0], str)
    ):
        raise SpeechError("SPEECH_PROVIDER_ERROR", 502)
    try:
        audio = base64.b64decode(audios[0], validate=True)
    except (ValueError, binascii.Error) as exc:
        raise SpeechError("SPEECH_PROVIDER_ERROR", 502) from exc
    if (
        not audio.startswith(b"RIFF")
        or audio[8:12] != b"WAVE"
        or len(audio) > 5_000_000
    ):
        raise SpeechError("SPEECH_PROVIDER_ERROR", 502)
    return audio
