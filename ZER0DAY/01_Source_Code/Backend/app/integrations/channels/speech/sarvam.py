"""Sarvam REST speech for short, recorded turns."""

from base64 import b64decode

import httpx

from app.core.config import settings
from app.schemas.common import Language

AUDIO_NAMES = {
    "audio/wav": "turn.wav",
    "audio/ogg": "turn.ogg",
    "audio/mpeg": "turn.mp3",
}


class SpeechUnavailable(Exception):
    pass


def _post(endpoint, **kwargs):
    key = settings.sarvam_api_key.get_secret_value()
    if not key or settings.mock_integrations:
        raise SpeechUnavailable
    try:
        result = httpx.post(
            f"https://api.sarvam.ai/{endpoint}",
            headers={"api-subscription-key": key},
            timeout=30,
            **kwargs,
        )
        result.raise_for_status()
        return result.json()
    except (httpx.HTTPError, ValueError):
        raise SpeechUnavailable from None


def transcribe(audio: bytes, mime: str, language: Language) -> str:
    result = _post(
        "speech-to-text",
        data={
            "model": settings.sarvam_stt_model,
            "mode": "transcribe",
            "language_code": f"{language}-IN",
        },
        files={"file": (AUDIO_NAMES[mime], audio, mime)},
    )
    text = result.get("transcript") if isinstance(result, dict) else None
    if not isinstance(text, str) or not 1 <= len(text.strip()) <= 4096:
        raise SpeechUnavailable
    return text.strip()


def synthesize(text: str, language: Language) -> str:
    request = {
        "text": text,
        "language_code": f"{language}-IN",
        "model": settings.sarvam_tts_model,
        "output_audio_codec": "wav",
        "speaker": settings.sarvam_tts_speaker or "shubh_enhi_ads",
    }
    try:
        result = _post("text-to-speech", json=request)
        audio = result["audios"][0]
        if not isinstance(audio, str) or not b64decode(audio, validate=True):
            raise SpeechUnavailable
        return audio
    except (KeyError, IndexError, TypeError, ValueError):
        raise SpeechUnavailable from None
