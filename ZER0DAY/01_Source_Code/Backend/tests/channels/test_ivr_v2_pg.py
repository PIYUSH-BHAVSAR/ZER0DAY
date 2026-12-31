"""V2 registration tests must run only against the named disposable database."""

import os
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.agents.ivr_v2.schemas import VoiceExtraction
from app.api.channels import ivr_v2
from app.core.database import postgres_url
from app.main import app
from app.models.grievance import Grievance, Review
from app.models.identity import User
from app.models.ivr_v2 import VoiceCall, VoiceTurn
from app.schemas.auth import Principal
from app.services.intake.conversation import IntakeError
from app.services.ivr_v2 import conversation
from app.services.ivr_v2.canonical_session_bridge import prepare
from app.services.policy import registration

TEST_URL = os.getenv("HF_TEST_IVR_V2_DATABASE_URL", "")
pytestmark = pytest.mark.skipif(
    not TEST_URL,
    reason="requires an explicitly configured disposable IVR v2 database",
)


@pytest.fixture
def setup(monkeypatch):
    engine = create_engine(postgres_url(TEST_URL))
    monkeypatch.setattr(ivr_v2, "engine", lambda: engine)
    monkeypatch.setattr(ivr_v2.settings if hasattr(ivr_v2, "settings") else conversation.settings, "sarvam_ivr_api_token", SecretStr("v2-test-token"))
    monkeypatch.setattr(registration, "prepare", lambda *args, **kwargs: registration.Advice())
    monkeypatch.setattr(conversation.settings, "mock_integrations", False)
    monkeypatch.setattr(conversation.settings, "google_maps_api_key", SecretStr("test-key"))
    monkeypatch.setattr(conversation, "resolve_place", lambda place, talukas: {"locality": "Demo Ward", "taluka": "Nanded"} if "Demo Ward" in place else {})

    def extract(state, message, categories, cid):
        facts = {
            "problem": {"description": "Synthetic damaged road"},
            "garden": {"spoken_location": "garden nearby"},
            "area": {"spoken_location": "Demo Ward, Nanded", "locality": "Demo Ward", "taluka": "Nanded"},
            "urgent": {"urgency": "high"},
            "category": {"category_id_suggestion": "C001"},
            "duration": {"duration": "three days"},
            "people": {"affected_population": "ten households"},
            "severity": {"severity": "high"},
            "correction": {"description": "Synthetic pothole on road"},
            "detail": {},
            "question": {},
        }
        return VoiceExtraction(intent="information" if message == "question" else "complaint", **facts[message])

    monkeypatch.setattr(conversation, "extract", extract)
    try:
        yield engine
    finally:
        engine.dispose()


def test_ten_turns_review_correction_registration_and_replay(setup):
    interaction = "v2-test-" + uuid4().hex
    headers = {"Authorization": "Bearer v2-test-token"}

    def send(client, number, message, language="mr"):
        return client.post("/api/channels/ivr/v2/webhook", headers=headers, json={"interaction_id": interaction, "caller_id": "synthetic-caller", "message_id": f"turn-{number}", "message": message, "language": language})

    with Session(setup) as db:
        before = db.scalar(select(func.count()).select_from(Grievance))
    with TestClient(app) as client:
        assert send(client, 1, "problem").status_code == 200
        first = send(client, 2, "garden").json()
        assert first["status"] == "collecting_details"
        assert first["ready_to_confirm"] is False
        assert send(client, 3, "area").status_code == 200
        messages = ["urgent", "category", "duration", "people", "severity", "detail", "correction"]
        results = [send(client, n, message) for n, message in enumerate(messages, 4)]
        assert all(r.status_code == 200 for r in results)
        assert all(r.json()["session_id"] == first["session_id"] for r in results)
        assert results[-1].json()["ready_to_confirm"]
        assert "Synthetic pothole" in results[-1].json()["reply"]
        retry = send(client, 10, "correction")
        assert retry.status_code == 200
        assert retry.json() == results[-1].json()
        assert send(client, 10, "detail").status_code == 409
        receipt = send(client, 11, "हो")
        assert receipt.status_code == 200, receipt.text
        assert receipt.json()["reference"].startswith("GRV-")
        assert receipt.json()["status"] == "human_review"
        assert send(client, 11, "हो").json()["reference"] == receipt.json()["reference"]
        assert send(client, 12, "हो").json()["reference"] == receipt.json()["reference"]
    with Session(setup) as db:
        assert db.scalar(select(func.count()).select_from(Grievance)) == before + 1
        assert db.scalar(select(func.count()).select_from(Review)) >= 1
        call = db.get(VoiceCall, ivr_v2._hash(interaction))
        assert call.session_id is not None
        assert db.scalar(select(func.count()).select_from(VoiceTurn).where(VoiceTurn.interaction_key == call.interaction_key)) == 12


@pytest.mark.parametrize("language", ["mr", "hi", "en"])
def test_language_and_information_turn(setup, monkeypatch, language):
    monkeypatch.setattr(registration, "answer_information", lambda db, question, lang: "verified synthetic information")
    interaction = "v2-lang-" + uuid4().hex
    headers = {"Authorization": "Bearer v2-test-token"}
    with TestClient(app) as client:
        first = client.post("/api/channels/ivr/v2/webhook", headers=headers, json={"interaction_id": interaction, "caller_id": "synthetic", "message_id": "one", "message": "problem", "language": language})
        info = client.post("/api/channels/ivr/v2/webhook", headers=headers, json={"interaction_id": interaction, "caller_id": "synthetic", "message_id": "two", "message": "question", "language": language})
    assert first.status_code == info.status_code == 200
    assert first.json()["session_id"] == info.json()["session_id"]
    assert info.json()["reply"] == "verified synthetic information"
    assert info.json()["reference"] is None


def test_emergency_skips_extraction_and_provider_failure_retries(setup, monkeypatch):
    interaction = "v2-emergency-" + uuid4().hex
    headers = {"Authorization": "Bearer v2-test-token"}
    path = "/api/channels/ivr/v2/webhook"
    payload = {"interaction_id": interaction, "caller_id": "synthetic", "message_id": "one", "message": "आग लागली आहे", "language": "mr"}
    with TestClient(app) as client:
        emergency = client.post(path, headers=headers, json=payload)
        assert emergency.status_code == 200
        assert emergency.json()["reference"] is None
        assert "तातडीच्या धोक्यात" in emergency.json()["reply"]
        original = conversation.extract
        monkeypatch.setattr(conversation, "extract", lambda *args: (_ for _ in ()).throw(RuntimeError("private provider failure")))
        failed_payload = {**payload, "message_id": "two", "message": "problem"}
        failure = client.post(path, headers=headers, json=failed_payload)
        assert failure.status_code == 503
        assert "private provider" not in failure.text
        monkeypatch.setattr(conversation, "extract", original)
        retry = client.post(path, headers=headers, json=failed_payload)
        assert retry.status_code == 200


def test_bridge_rejects_wrong_owner_and_unverified_location(setup):
    with Session(setup) as db, db.begin():
        user = User(subject="ivr:v2:guard:" + uuid4().hex)
        db.add(user)
        db.flush()
        owner = Principal(user_id=user.id, guest=True)
        other = Principal(user_id=uuid4(), guest=True)
        state = conversation.empty_state("mr")
        call = type("Call", (), {"citizen_id": owner.user_id, "session_id": None, "reviewed_revision": None, "revision": 1, "schema_version": 1})()
        with pytest.raises(IntakeError) as denied:
            prepare(db, other, call, state, "review")
        assert denied.value.status == 403
        with pytest.raises(IntakeError) as unverified:
            prepare(db, owner, call, state, "review")
        assert unverified.value.code == "LOCATION_UNVERIFIED"


def test_concurrent_independent_calls(setup):
    path = "/api/channels/ivr/v2/webhook"
    headers = {"Authorization": "Bearer v2-test-token"}
    calls = ["v2-parallel-" + uuid4().hex for _ in range(2)]

    def send(interaction):
        with TestClient(app) as client:
            return client.post(path, headers=headers, json={"interaction_id": interaction, "caller_id": "synthetic", "message_id": "one", "message": "problem", "language": "en"})

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(send, calls))
    assert all(response.status_code == 200 for response in responses)
    assert responses[0].json()["session_id"] != responses[1].json()["session_id"]


def test_caller_isolation(setup):
    interaction = "v2-isolation-" + uuid4().hex
    path = "/api/channels/ivr/v2/webhook"
    headers = {"Authorization": "Bearer v2-test-token"}
    payload = {"interaction_id": interaction, "caller_id": "synthetic-a", "message_id": "one", "message": "problem", "language": "en"}
    with TestClient(app) as client:
        assert client.post(path, headers=headers, json=payload).status_code == 200
        assert client.post(path, headers=headers, json={**payload, "caller_id": "synthetic-b", "message_id": "two"}).status_code == 403


def test_concurrent_same_call_serializes_turns(setup):
    interaction = "v2-same-" + uuid4().hex
    path = "/api/channels/ivr/v2/webhook"
    headers = {"Authorization": "Bearer v2-test-token"}

    def send(number):
        with TestClient(app) as client:
            return client.post(path, headers=headers, json={"interaction_id": interaction, "caller_id": "synthetic", "message_id": f"turn-{number}", "message": "problem", "language": "en"})

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(send, (1, 2)))
    assert all(response.status_code == 200 for response in responses)
    assert responses[0].json()["session_id"] == responses[1].json()["session_id"]
    with Session(setup) as db:
        assert db.scalar(select(func.count()).select_from(VoiceTurn).where(VoiceTurn.interaction_key == ivr_v2._hash(interaction))) == 2


def test_bridge_rejects_invalid_jurisdiction_and_stale_schema(setup):
    with Session(setup) as db, db.begin():
        user = User(subject="ivr:v2:guard:" + uuid4().hex)
        db.add(user)
        db.flush()
        owner = Principal(user_id=user.id, guest=True)
        state = conversation.empty_state("mr")
        state["location_verified"] = True
        state["draft"].update(description="Synthetic road issue", locality="Demo Ward", taluka="Unsupported", urgency="high", category_id_suggestion="C001")
        call = type("Call", (), {"citizen_id": owner.user_id, "session_id": None, "reviewed_revision": None, "revision": 1, "schema_version": 1})()
        with pytest.raises(IntakeError) as unsupported:
            prepare(db, owner, call, state, "review")
        assert unsupported.value.code == "JURISDICTION_UNVERIFIED"
        state["draft"]["taluka"] = "Nanded"
        call.schema_version = 999
        with pytest.raises(IntakeError) as stale:
            prepare(db, owner, call, state, "review")
        assert stale.value.code == "SCHEMA_CHANGED"
