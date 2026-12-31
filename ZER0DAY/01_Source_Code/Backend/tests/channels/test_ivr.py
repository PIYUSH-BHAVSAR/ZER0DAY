"""Isolated Sarvam boundary tests; no provider, database, or LLM calls."""

from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr, ValidationError
from starlette.requests import Request

from app.api.channels import ivr
from app.main import app
from app.schemas.intake import Draft, Receipt, SessionView
from app.services.intake.conversation import IntakeError


def body(message="There is a leak", language="en"):
    return ivr.IVRRequest(
        interaction_id="call-1",
        caller_id="caller-1",
        message_id="turn-1",
        message=message,
        language=language,
    )


def state(ready=False, revision=1):
    return SessionView(
        correlation_id="cid",
        session_id=str(uuid4()),
        assistant_message="Which area?",
        draft=Draft(
            original_text="There is a leak",
            description="Water pipe leak",
            category_id_suggestion="C001",
            locality="Market",
            taluka="Nanded",
            duration="two days",
            urgency="urgent",
            severity=None,
            affected_population="twenty homes",
            attachments=[],
            custom_fields={},
        ),
        missing_fields=[] if ready else ["locality"],
        schema_version=1,
        revision=revision,
        ready_to_confirm=ready,
    )


def call(session_id=None, reviewed=False):
    return SimpleNamespace(
        session_id=session_id,
        review_revision=1 if reviewed else None,
        review_schema_version=1 if reviewed else None,
        submission_id=uuid4(),
        reference=None,
        outcome=None,
    )


def test_disabled_and_invalid_token(monkeypatch):
    payload = body().model_dump()
    monkeypatch.setattr(ivr.settings, "sarvam_ivr_api_token", SecretStr(""))
    with TestClient(app) as client:
        assert client.post("/api/channels/ivr/webhook", json=payload).status_code == 404
    monkeypatch.setattr(ivr.settings, "sarvam_ivr_api_token", SecretStr("secret"))
    with TestClient(app) as client:
        path = "/api/channels/ivr/webhook"
        assert client.post(path, json=payload).status_code == 401
        assert client.post(path, json=payload, headers={"Authorization": "Bearer wrong"}).status_code == 401


def test_valid_credential(monkeypatch):
    monkeypatch.setattr(ivr.settings, "sarvam_ivr_api_token", SecretStr("secret"))
    request = Request({"type": "http", "headers": [(b"authorization", b"Bearer secret")]})
    assert ivr._credential(request) is None


@pytest.mark.parametrize("language", ["mr", "hi", "en"])
def test_languages_and_spoken_summary(monkeypatch, language):
    monkeypatch.setattr(ivr, "receive", lambda *args, **kwargs: state(True))
    monkeypatch.setattr(ivr, "_summary", lambda db, draft, lang: f"summary {lang}: {draft.draft.description}")
    result = ivr._process(None, None, call(), body(language=language), "cid")
    assert result.status == "awaiting_confirmation"
    assert result.ready_to_confirm
    assert "Water pipe leak" in result.reply
    assert result.language == language


def test_language_switch_and_session_continuity(monkeypatch):
    seen = []

    def receive(db, actor, message, cid):
        seen.append(message)
        return state()

    monkeypatch.setattr(ivr, "receive", receive)
    first = ivr._process(None, None, call(), body(language="mr"), "cid")
    second = ivr._process(None, None, call(first.session_id), body(language="hi"), "cid")
    assert seen[0].session_id is None
    assert seen[1].session_id == first.session_id
    assert [item.language for item in seen] == ["mr", "hi"]
    assert all(item.channel == "ivr" for item in seen)
    assert second.status == "collecting_details"


def test_confirmation_uses_existing_service(monkeypatch):
    draft = state(True)
    monkeypatch.setattr(ivr, "resume", lambda *args, **kwargs: draft)
    captured = []

    def confirm(db, actor, session_id, data, cid, *, channel):
        captured.append((session_id, data, channel))
        return Receipt(
            correlation_id="cid",
            grievance_id="grievance-1",
            reference="GRV-123",
            submitted_at=datetime(2026, 12, 30, 10, tzinfo=timezone.utc),
            status="HUMAN_REVIEW",
        )

    monkeypatch.setattr(ivr, "confirm", confirm)
    current = call(draft.session_id, reviewed=True)
    result = ivr._process(SimpleNamespace(commit=lambda: None), None, current, body("yes"), "cid")
    assert result.reference == "GRV-123"
    assert result.status == "human_review"
    assert captured[0][0] == draft.session_id
    assert captured[0][1].client_submission_id == current.submission_id
    assert captured[0][2] == "ivr"


def test_correction_and_stale_confirmation(monkeypatch):
    draft = state(True)
    monkeypatch.setattr(ivr, "resume", lambda *args, **kwargs: draft)
    monkeypatch.setattr(ivr, "receive", lambda *args, **kwargs: state(False, 2))
    correction = ivr._process(None, None, call(draft.session_id, reviewed=True), body("The area is Old Market"), "cid")
    assert correction.status == "collecting_details"
    monkeypatch.setattr(ivr, "resume", lambda *args, **kwargs: state(True, 2))
    with pytest.raises(IntakeError) as exc:
        ivr._process(SimpleNamespace(commit=lambda: None), None, call(draft.session_id, reviewed=True), body("yes"), "cid")
    assert exc.value.code == "STALE_DRAFT"


def test_request_validation():
    assert body(language="MR-IN").language == "mr"
    for language in ("fr", "mr-XX"):
        with pytest.raises(ValidationError):
            body(language=language)
    with pytest.raises(ValidationError):
        ivr.IVRRequest(**{**body().model_dump(), "unexpected": "field"})
