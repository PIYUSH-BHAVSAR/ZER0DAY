import asyncio
import base64
from types import SimpleNamespace

import httpx
import pytest
from fastapi import HTTPException

from app.api.channels import speech
from app.integrations.channels.speech import local_speech as sarvam


@pytest.fixture(autouse=True)
def local_dev(monkeypatch):
    monkeypatch.setenv("SPEECH_LOCAL_DEV_ENABLED", "true")
    monkeypatch.setenv("SARVAM_API_KEY", "test-secret")
    monkeypatch.setattr(speech.settings, "app_env", "development")
    speech._calls.clear()


def request(origin="http://localhost:5173", client="127.0.0.1", server="127.0.0.1"):
    return SimpleNamespace(
        scope={"server": (server, 8000)},
        client=SimpleNamespace(host=client),
        headers={"origin": origin},
    )


def test_local_gate_and_rate_limit(monkeypatch):
    for changed in (
        request(client="8.8.8.8"),
        request(server="0.0.0.0"),
        request(origin="https://evil.test"),
    ):
        with pytest.raises(HTTPException) as exc:
            speech._authorize(changed)
        assert exc.value.status_code == 403
    monkeypatch.setattr(speech.settings, "app_env", "production")
    with pytest.raises(HTTPException) as exc:
        speech._authorize(request())
    assert exc.value.status_code == 403
    monkeypatch.setattr(speech.settings, "app_env", "development")
    for _ in range(6):
        speech._authorize(request())
    with pytest.raises(HTTPException) as exc:
        speech._authorize(request())
    assert exc.value.status_code == 429


def test_route_upload_checks_and_response(monkeypatch):
    class Upload:
        scope = {"server": ("127.0.0.1", 8000)}
        client = SimpleNamespace(host="127.0.0.1")
        headers = {
            "origin": "http://localhost:5173",
            "x-language-code": "en-IN",
            "x-audio-duration-seconds": "2",
            "content-type": "audio/webm",
        }

        async def stream(self):
            yield b"audio"

    async def fake_transcribe(audio, mime, language):
        assert (audio, mime, language) == (b"audio", "audio/webm", "en-IN")
        return "hello", "en-IN"

    monkeypatch.setattr(speech.sarvam, "transcribe", fake_transcribe)
    upload = Upload()
    assert asyncio.run(speech.transcribe(upload)) == {
        "transcript": "hello",
        "language_code": "en-IN",
    }
    upload.headers = {**upload.headers, "x-audio-duration-seconds": "31"}
    with pytest.raises(HTTPException) as exc:
        asyncio.run(speech.transcribe(upload))
    assert exc.value.status_code == 422
    upload.headers = {
        **upload.headers,
        "x-audio-duration-seconds": "2",
        "content-type": "image/png",
    }
    with pytest.raises(HTTPException) as exc:
        asyncio.run(speech.transcribe(upload))
    assert exc.value.status_code == 415


def test_provider_requests_and_audio_decoding(monkeypatch):
    seen = []
    wav = b"RIFF\x00\x00\x00\x00WAVEtest"

    def respond(req):
        seen.append(req)
        assert req.headers["api-subscription-key"] == "test-secret"
        if req.url.path == "/speech-to-text":
            assert b"saaras:v4" in req.content and b'name="file"' in req.content
            return httpx.Response(
                200, json={"transcript": " नमस्ते ", "language_code": "hi-IN"}
            )
        assert req.url.path == "/text-to-speech"
        assert req.headers["content-type"] == "application/json"
        assert b'"language_code":"mr-IN"' in req.content
        assert b'"speaker"' not in req.content
        return httpx.Response(200, json={"audios": [base64.b64encode(wav).decode()]})

    actual = httpx.AsyncClient
    monkeypatch.setattr(
        sarvam.httpx,
        "AsyncClient",
        lambda **kw: actual(transport=httpx.MockTransport(respond)),
    )
    assert asyncio.run(sarvam.transcribe(b"audio", "audio/webm", "hi-IN")) == (
        "नमस्ते",
        "hi-IN",
    )
    assert asyncio.run(sarvam.synthesize("नमस्कार", "mr-IN")) == wav
    assert len(seen) == 2


def test_provider_failures(monkeypatch):
    actual = httpx.AsyncClient
    monkeypatch.setattr(
        sarvam.httpx,
        "AsyncClient",
        lambda **kw: actual(
            transport=httpx.MockTransport(lambda req: httpx.Response(403))
        ),
    )
    with pytest.raises(sarvam.SpeechError) as exc:
        asyncio.run(sarvam.transcribe(b"x", "audio/webm", "en-IN"))
    assert exc.value.code == "SPEECH_CREDENTIALS"
    monkeypatch.setenv("SARVAM_API_KEY", "")
    with pytest.raises(sarvam.SpeechError) as exc:
        asyncio.run(sarvam.synthesize("Hello", "en-IN"))
    assert exc.value.code == "SPEECH_NOT_CONFIGURED"


def test_rejects_invalid_audio_response_and_language(monkeypatch):
    actual = httpx.AsyncClient
    monkeypatch.setattr(
        sarvam.httpx,
        "AsyncClient",
        lambda **kw: actual(
            transport=httpx.MockTransport(
                lambda req: httpx.Response(200, json={"audios": ["bad"]})
            )
        ),
    )
    with pytest.raises(sarvam.SpeechError) as exc:
        asyncio.run(sarvam.synthesize("Hi", "en-IN"))
    assert exc.value.code == "SPEECH_PROVIDER_ERROR"
    with pytest.raises(sarvam.SpeechError) as exc:
        asyncio.run(sarvam.transcribe(b"x", "audio/webm", "fr-FR"))
    assert exc.value.code == "INVALID_LANGUAGE"


def test_synthesis_fallback(monkeypatch):
    async def unavailable(*args):
        raise speech.SpeechError("SPEECH_NETWORK_ERROR", 502)

    monkeypatch.setattr(speech.sarvam, "synthesize", unavailable)
    monkeypatch.setattr(
        speech.fallback, "synthesize", lambda text, lang: base64.b64encode(b"audio")
    )
    response = asyncio.run(
        speech.synthesize(
            speech.SynthesisRequest(text="test", language_code="en-IN"), request()
        )
    )
    assert response.body == b"audio"
