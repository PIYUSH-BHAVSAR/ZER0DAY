"""Test owner-scoped intake against an explicitly configured disposable database."""

import os
from base64 import b64decode
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.agents.intake.agent import Change, Extraction
from app.api.dependencies import authenticated, session
from app.core.auth import Identity
from app.core.database import postgres_url
from app.integrations.channels.speech import sarvam
from app.main import app
from app.models.conversation import ConversationSession, Message
from app.models.evidence import Evidence
from app.models.grievance import Grievance
from app.models.policy import CategoryPolicy, Department, PolicyVersion
from app.services.intake import conversation
from scripts.seed import load

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable database"
)


@pytest.fixture
def setup(monkeypatch):
    monkeypatch.setattr(conversation.settings, "mock_integrations", False)
    monkeypatch.setattr(
        conversation,
        "classify",
        lambda text, language, cid: (
            "information"
            if conversation.registration.information_turn(text) == "information"
            else "complaint"
        ),
    )
    engine = create_engine(postgres_url(os.environ["HF_TEST_DATABASE_URL"]))
    with engine.connect() as conn:
        tx = conn.begin()
        with Session(conn, join_transaction_mode="create_savepoint") as db:
            policy = db.scalar(
                select(PolicyVersion).where(PolicyVersion.active.is_(True))
            )
            if not policy:
                policy = PolicyVersion(
                    sequence=1, checksum="test", active=True, configuration={}
                )
                db.add(policy)
                db.flush()
            if db.get(CategoryPolicy, (policy.id, "C001")) is None:
                (departments, categories, _), _, _ = load()
                category = next(
                    row for row in categories if row["category_id"] == "C001"
                )
                department_id = category["responsible_department_id"]
                if not db.get(Department, department_id):
                    db.add(
                        Department(
                            **next(
                                row
                                for row in departments
                                if row["department_id"] == department_id
                            )
                        )
                    )
                    db.flush()
                db.add(
                    CategoryPolicy(**category, version_id=policy.id, required_fields=[])
                )
            db.commit()
            actor = [Identity(f"supabase:{uuid4()}", True)]
            app.dependency_overrides[authenticated] = lambda: actor[0]
            app.dependency_overrides[session] = lambda: db
            try:
                with TestClient(app) as client:
                    yield client, db, actor
            finally:
                app.dependency_overrides.clear()
                tx.rollback()
    engine.dispose()


def payload(text, number=1, draft=None):
    return dict(
        session_id=draft,
        message_id=f"message-{number}",
        channel="web",
        language="mr",
        text=text,
        attachments=[],
    )


def test_intake_lifecycle(setup, monkeypatch):
    client, db, actor = setup
    path = "/api/intake/messages"
    calls = []

    def extract(draft, question, text, categories, cid):
        calls.append(text)
        if text == "leak":
            return Extraction(
                changes=[
                    Change(field=key, value=value)
                    for key, value in {
                        "description": "Water pipe leak",
                        "urgency": "urgent",
                        "category_id_suggestion": "invented",
                    }.items()
                ]
            )
        assert "?" in question or text == "Correction"
        return Extraction(
            changes=[
                Change(field=key, value=value)
                for key, value in {"locality": text, "taluka": "Nanded"}.items()
            ]
        )

    monkeypatch.setattr(conversation, "extract", extract)
    first = client.post(path, json=payload("leak"))
    assert first.status_code == 200, first.text
    initial = first.json()
    assert initial["correlation_id"] == first.headers["X-Correlation-ID"]
    draft_id = initial["session_id"]
    assert initial["revision"] == 1 and initial["missing_fields"] == [
        "locality",
        "taluka",
    ]
    assert initial["draft"]["category_id_suggestion"] is None
    assert not initial["ready_to_confirm"]
    assert first.headers["Cache-Control"] == "no-store"
    assert client.post(path, json=payload("leak")).json()["session_id"] == draft_id
    assert calls == ["leak"]
    assert (
        client.post(path, json=payload("changed")).json()["code"]
        == "IDEMPOTENCY_CONFLICT"
    )
    owner = actor[0]
    actor[0] = Identity(f"supabase:{uuid4()}", True)
    get_path = f"/api/intake/sessions/{draft_id}"
    assert client.get(get_path).status_code == 404
    assert client.post(path, json=payload("Intrusion", 2, draft_id)).status_code == 404
    actor[0] = owner
    assert client.get(get_path).json()["revision"] == 1
    reply = client.post(path, json=payload("Demo Ward", 2, draft_id)).json()
    assert (
        reply["missing_fields"] == ["category_id_suggestion"] and reply["revision"] == 2
    )
    assert reply["draft"]["original_text"] == "leak"
    assert reply["draft"]["description"] == "Water pipe leak"
    revised = client.post(path, json=payload("Correction", 3, draft_id)).json()
    assert revised["draft"]["locality"] == "Correction" and revised["revision"] == 3
    assert db.scalar(select(func.count()).select_from(ConversationSession)) == 1
    assert db.scalar(select(func.count()).select_from(Message)) == 3
    assert db.scalar(select(func.count()).select_from(Grievance)) == 0


def test_failure_retry_and_concurrent_revision(setup, monkeypatch):
    client, db, _ = setup
    path = "/api/intake/messages"

    def unavailable(*args):
        raise RuntimeError("private provider text")

    monkeypatch.setattr(conversation, "extract", unavailable)
    fail = client.post(path, json=payload("retry"))
    assert fail.status_code == 503 and "private provider text" not in fail.text
    assert db.scalar(select(func.count()).select_from(Message)) == 0
    db.rollback()
    monkeypatch.setattr(conversation, "extract", lambda *args: Extraction(changes=[]))
    first = client.post(path, json=payload("retry")).json()

    def racing(*args):
        row = db.scalar(select(ConversationSession))
        row.revision += 1
        db.commit()
        return Extraction(changes=[Change(field="locality", value="stale answer")])

    monkeypatch.setattr(conversation, "extract", racing)
    response = client.post(path, json=payload("new answer", 2, first["session_id"]))
    assert response.status_code == 409 and response.json()["code"] == "STALE_DRAFT"
    assert (
        client.get(f"/api/intake/sessions/{first['session_id']}").json()["draft"][
            "locality"
        ]
        is None
    )


def confirm_body(session_id, revision, schema_version, sub_id=None):
    sub_id = sub_id or str(uuid4())
    return dict(
        revision=revision,
        schema_version=schema_version,
        client_submission_id=sub_id,
        confirmed=True,
    )


def _build_complete_draft(
    client, db, monkeypatch, actor, description="Water pipe leak"
):
    """Drive two messages to produce a draft with all required fields filled."""
    monkeypatch.setattr(conversation, "resolve_place", lambda place, talukas: {"locality": "Demo Ward", "taluka": "Nanded"})

    def extract_complete(draft, question, text, categories, cid):
        return Extraction(
            changes=[
                Change(field="description", value=description),
                Change(field="locality", value="Demo Ward"),
                Change(field="taluka", value="Nanded"),
                Change(field="urgency", value="high"),
                Change(field="category_id_suggestion", value="C001"),
            ]
        )

    monkeypatch.setattr(conversation, "extract", extract_complete)
    path = "/api/intake/messages"
    r = client.post(path, json=payload("All fields in one go", number=10))
    assert r.status_code == 200, r.text
    data = r.json()
    if data["missing_fields"] == ["location_confirmation"]:
        confirmation = client.post(
            path,
            json=payload("yes", number=11, draft=data["session_id"]),
        )
        assert confirmation.status_code == 200, confirmation.text
        data = confirmation.json()
    assert data["ready_to_confirm"], (
        f"expected ready_to_confirm, missing={data['missing_fields']}"
    )
    return data["session_id"], data["revision"], data["schema_version"]


def test_confirm_happy_path(setup, monkeypatch):
    client, db, actor = setup
    sid, rev, sv = _build_complete_draft(client, db, monkeypatch, actor)
    sub_id = str(uuid4())
    r = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, sv, sub_id),
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["status"] in ("REGISTERED", "HUMAN_REVIEW")
    assert body["reference"].startswith("GRV-")
    assert body["tracking_secret"] is not None
    assert body["correlation_id"] == r.headers["X-Correlation-ID"]
    # Session must be marked confirmed.
    db.expire_all()
    sess = db.scalar(
        select(ConversationSession).where(ConversationSession.id == UUID(sid))
    )
    assert sess.confirmed_at is not None
    # Exactly one grievance created.
    assert db.scalar(select(func.count()).select_from(Grievance)) == 1


def test_confirm_idempotent(setup, monkeypatch):
    client, db, _ = setup
    sid, rev, sv = _build_complete_draft(client, db, monkeypatch, _)
    sub_id = str(uuid4())
    body = confirm_body(sid, rev, sv, sub_id)
    r1 = client.post(f"/api/intake/sessions/{sid}/confirm", json=body)
    r2 = client.post(f"/api/intake/sessions/{sid}/confirm", json=body)
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.json()["grievance_id"] == r2.json()["grievance_id"]
    assert r1.json()["reference"] == r2.json()["reference"]
    assert r2.json()["tracking_secret"] is None
    # Still only one grievance.
    assert db.scalar(select(func.count()).select_from(Grievance)) == 1


def test_confirm_stale_revision(setup, monkeypatch):
    client, db, _ = setup
    sid, rev, sv = _build_complete_draft(client, db, monkeypatch, _)
    r = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev + 1, sv),
    )
    assert r.status_code == 409
    assert r.json()["code"] == "STALE_DRAFT"


def test_confirm_schema_mismatch(setup, monkeypatch):
    client, db, _ = setup
    sid, rev, sv = _build_complete_draft(client, db, monkeypatch, _)
    r = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, sv + 1),
    )
    assert r.status_code == 409
    assert r.json()["code"] == "SCHEMA_CHANGED"


def test_confirm_incomplete_draft(setup, monkeypatch):
    """A draft that is not ready_to_confirm must be rejected."""

    def extract_partial(draft, question, text, categories, cid):
        return Extraction(changes=[Change(field="description", value="Partial")])

    monkeypatch.setattr(conversation, "extract", extract_partial)
    client, db, actor = setup
    r = client.post(
        "/api/intake/messages",
        json=payload("partial input", number=20),
    )
    assert r.status_code == 200
    data = r.json()
    assert not data["ready_to_confirm"]
    sid, rev, sv = data["session_id"], data["revision"], data["schema_version"]
    r2 = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, sv),
    )
    assert r2.status_code == 422
    assert r2.json()["code"] == "DRAFT_INCOMPLETE"


def test_confirm_wrong_owner(setup, monkeypatch):
    client, db, actor = setup
    sid, rev, sv = _build_complete_draft(client, db, monkeypatch, actor)
    # Switch to a different citizen.
    original = actor[0]
    actor[0] = Identity(f"supabase:{uuid4()}", True)
    r = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, sv),
    )
    assert r.status_code == 404
    actor[0] = original


def test_confirm_already_confirmed(setup, monkeypatch):
    client, db, _ = setup
    sid, rev, sv = _build_complete_draft(client, db, monkeypatch, _)
    sub_id = str(uuid4())
    body = confirm_body(sid, rev, sv, sub_id)
    r1 = client.post(f"/api/intake/sessions/{sid}/confirm", json=body)
    assert r1.status_code == 200
    # Second call with same sub_id — idempotent, same grievance.
    r2 = client.post(f"/api/intake/sessions/{sid}/confirm", json=body)
    assert r2.status_code == 200
    assert r1.json()["grievance_id"] == r2.json()["grievance_id"]
    # Different sub_id on an already-confirmed session → stale.
    r3 = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, sv),  # new random sub_id
    )
    assert r3.status_code == 409
    assert r3.json()["code"] == "STALE_DRAFT"


@pytest.mark.parametrize("channel", ["ivr", "whatsapp"])
def test_simulated_channel_with_attachment(setup, monkeypatch, tmp_path, channel):
    client, db, actor = setup
    settings = conversation.settings
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "channel_simulators_enabled", True)
    monkeypatch.setattr(settings, "mock_integrations", True)
    monkeypatch.setattr(settings, "intake_upload_dir", tmp_path)
    endpoint = f"/api/channels/simulate/{channel}"
    callback = endpoint + "/webhook"
    first = {"message_id": "event-0", "text": "Water pipe leak", "speak_reply": True}
    result = client.post(callback, json=first)
    assert result.status_code == 200, result.text
    assert result.json()["speech_status"] == "unavailable"
    sid = result.json()["draft"]["session_id"]
    assert client.post(callback, json=first).json()["draft"]["session_id"] == sid
    assert client.get(f"/api/intake/sessions/{sid}").status_code == 404

    upload = f"/api/intake/sessions/{sid}/attachments?channel={channel}"
    headers = {"Content-Type": "image/png"}
    png = b64decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aB9sAAAAASUVORK5CYII="
    )
    assert client.post(upload, content=b"fake", headers=headers).status_code == 415
    owner = actor[0]
    actor[0] = Identity(f"supabase:{uuid4()}", True)
    assert client.post(upload, content=png, headers=headers).status_code == 404
    assert client.get(f"{endpoint}/sessions/{sid}").status_code == 404
    actor[0] = owner
    staged = client.post(upload, content=png, headers=headers)
    assert staged.status_code == 201, staged.text
    attachment_id = staged.json()["attachment_id"]
    evidence_id = UUID(attachment_id)
    assert (tmp_path / evidence_id.hex).read_bytes() == png
    result = client.post(
        callback,
        json={
            "session_id": sid,
            "message_id": "attachment",
            "attachments": [attachment_id],
        },
    )
    assert result.status_code == 200, result.text
    for number, answer in enumerate(("Demo Ward", "Nanded", "Urgent", "C001"), start=1):
        result = client.post(
            callback,
            json={
                "session_id": sid,
                "message_id": f"event-{number}",
                "text": answer,
            },
        )
        assert result.status_code == 200, result.text
    draft = result.json()["draft"]
    assert draft["ready_to_confirm"] and draft["draft"]["attachments"] == [
        attachment_id
    ]
    receipt = client.post(
        f"{endpoint}/sessions/{sid}/confirm",
        json=confirm_body(sid, draft["revision"], draft["schema_version"]),
    )
    assert receipt.status_code == 200, receipt.text
    assert (
        str(db.get(Evidence, evidence_id).grievance_id)
        == receipt.json()["grievance_id"]
    )


def test_speech_callback(setup, monkeypatch):
    client, db, _ = setup
    settings = conversation.settings
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "channel_simulators_enabled", False)
    monkeypatch.setattr(settings, "sarvam_api_key", SecretStr("synthetic"))
    path = "/api/channels/simulate/ivr/webhook"
    body = {
        "message_id": "voice-1",
        "audio_base64": "UklGRg==",
        "audio_type": "audio/wav",
        "language": "mr",
        "speak_reply": True,
    }
    assert client.post(path, json=body).status_code == 404
    monkeypatch.setattr(settings, "channel_simulators_enabled", True)
    assert client.post(path, json={**body, "audio_base64": "!!!!"}).status_code == 422
    calls = []

    def speech(url, **kwargs):
        calls.append(url)
        assert kwargs["headers"]["api-subscription-key"] == "synthetic"
        if url.endswith("/speech-to-text"):
            assert kwargs["data"]["model"] == settings.sarvam_stt_model
            assert kwargs["data"]["language_code"] == "mr-IN"
            assert kwargs["files"]["file"][1] == b"RIFF"
            return sarvam.httpx.Response(
                200,
                request=sarvam.httpx.Request("POST", url),
                json={"transcript": "पाणी गळते"},
            )
        assert url.endswith("/text-to-speech")
        assert kwargs["json"]["model"] == settings.sarvam_tts_model
        assert kwargs["json"]["language_code"] == "mr-IN"
        return sarvam.httpx.Response(
            200,
            request=sarvam.httpx.Request("POST", url),
            json={"audios": ["UklGRg=="]},
        )

    monkeypatch.setattr(sarvam.httpx, "post", speech)
    monkeypatch.setattr(conversation, "extract", lambda *args: Extraction(changes=[]))
    result = client.post(path, json=body)
    assert result.status_code == 200, result.text
    assert result.json()["draft"]["draft"]["original_text"] == "पाणी गळते"
    assert result.json()["speech_status"] == "generated"
    assert result.json()["audio_base64"] == "UklGRg=="
    assert len(calls) == 2
    retry = client.post(path, json={**body, "speak_reply": False})
    assert retry.json()["draft"]["session_id"] == result.json()["draft"]["session_id"]
    assert client.post(path, json={**body, "audio_base64": "QUJD"}).status_code == 409
    assert len(calls) == 2
    assert db.scalar(select(func.count()).select_from(Message)) == 1


def test_rts_information_bypasses_complaint_questions(setup, monkeypatch):
    client, db, _ = setup
    question = (
        "When did the Maharashtra Right to Public Services Act, 2015 come into force?"
    )
    answer = "28 April 2015 — section 1(3), page 2."
    monkeypatch.setattr(
        conversation.registration, "answer_information", lambda *_: answer
    )
    response = client.post("/api/intake/messages", json=payload(question))
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["assistant_message"] == answer
    assert result["missing_fields"] == []
    assert not result["ready_to_confirm"]
    assert (
        client.post(
            f"/api/intake/sessions/{result['session_id']}/confirm",
            json=confirm_body(
                result["session_id"],
                result["revision"],
                result["schema_version"],
                str(uuid4()),
            ),
        ).status_code
        == 422
    )


def test_device_gps_controls_duplicate_matching(setup, monkeypatch):
    from app.agents.decision.agent import Proposal, Task

    client, db, _ = setup
    location_label = "Ward 1"

    def extract(*_):
        return Extraction(
            changes=[
                Change(field="description", value="Broken water main"),
                Change(field="locality", value=location_label),
                Change(field="taluka", value="Nanded"),
                Change(field="urgency", value="high"),
                Change(field="duration", value="today"),
                Change(field="category_id_suggestion", value="C001"),
            ]
        )

    proposal = Proposal(
        category_id="C001",
        confidence=0.99,
        kind="field_work",
        sentiment="neutral",
        severity=2,
        urgency=2,
        affected_population=2,
        rationale="Road damage",
        recommended_solution="Inspect site",
        possible_cause=None,
        historical_ids=[],
        tasks=[
            Task(key="inspect", category_id="C001", action="Inspect", depends_on=[])
        ],
    )
    monkeypatch.setattr(conversation, "extract", extract)
    monkeypatch.setattr(
        conversation.registration,
        "prepare",
        lambda *_: conversation.registration.Advice(
            proposal=proposal, vector=[1.0] + [0.0] * 383
        ),
    )

    monkeypatch.setattr(
        conversation, "interpret_location_reply", lambda *_: "confirm"
    )

    def submit(message_number, latitude):
        body = payload("Broken water main since today", number=message_number)
        body["location"] = {
            "latitude": latitude,
            "longitude": 77.30,
            "accuracy_m": 10,
            "device_timestamp": "2026-01-01T00:00:00Z",
        }
        response = client.post("/api/intake/messages", json=body)
        assert response.status_code == 200, response.text
        draft = response.json()
        assert draft["missing_fields"] == ["location_confirmation"]
        assert "device_location" not in draft
        assert (
            client.post("/api/intake/messages", json=body).json()["session_id"]
            == draft["session_id"]
        )
        bad_replay = {
            **body,
            "location": {**body["location"], "latitude": latitude + 0.001},
        }
        assert client.post("/api/intake/messages", json=bad_replay).status_code == 409
        confirmation = client.post(
            "/api/intake/messages",
            json=payload("Yes", number=message_number + 10, draft=draft["session_id"]),
        )
        assert confirmation.status_code == 200, confirmation.text
        draft = confirmation.json()
        assert draft["ready_to_confirm"]
        result = client.post(
            f"/api/intake/sessions/{draft['session_id']}/confirm",
            json=confirm_body(
                draft["session_id"],
                draft["revision"],
                draft["schema_version"],
                str(uuid4()),
            ),
        )
        assert result.status_code == 200, result.text
        g = db.get(Grievance, UUID(result.json()["grievance_id"]))
        stored = db.scalar(select(Message).where(Message.session_id == g.session_id))
        assert "latitude" not in stored.content
        assert g.priority_inputs["device_location"]["latitude"] == latitude
        return g.id, g.incident_id

    first_id, first_incident = submit(1, 19.15)
    location_label = "Main stand"
    second_id, second_incident = submit(2, 19.15018)
    location_label = "Ward 1"
    _, far_incident = submit(3, 19.16)
    assert first_id != second_id
    assert first_incident and first_incident == second_incident
    assert far_incident and first_incident != far_incident


def test_location_only_turn_fills_covered_intake_fields(setup, monkeypatch):
    from app.services.intake.geocoding import fields_from_address

    client, _, _ = setup
    monkeypatch.setattr(
        conversation,
        "extract",
        lambda *_: Extraction(
            changes=[Change(field="description", value="Streetlight is broken")]
        ),
    )
    first = client.post(
        "/api/intake/messages", json=payload("Streetlight is broken")
    ).json()
    assert first["missing_fields"][:2] == ["locality", "taluka"]
    address = {
        "village": "Kottirth",
        "county": "Nanded",
        "state_district": "Nanded District",
        "country_code": "in",
    }
    monkeypatch.setattr(
        conversation,
        "resolve_location",
        lambda location, talukas: fields_from_address(address, talukas),
    )
    body = payload(None, number=2, draft=first["session_id"])
    body["location"] = {
        "latitude": 19.15,
        "longitude": 77.30,
        "accuracy_m": 15,
        "device_timestamp": "2026-01-01T00:00:00Z",
    }
    response = client.post("/api/intake/messages", json=body)
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["draft"]["locality"] == "Kottirth"
    assert result["draft"]["taluka"] == "Nanded"
    assert result["missing_fields"][0] == "location_confirmation"
    interpreted = []

    def interpret(text, locality, taluka, correlation_id):
        interpreted.append((text, locality, taluka))
        return "confirm"

    monkeypatch.setattr(conversation, "interpret_location_reply", interpret)
    confirmed = client.post(
        "/api/intake/messages",
        json=payload("yep", number=3, draft=first["session_id"]),
    )
    assert confirmed.status_code == 200, confirmed.text
    assert interpreted == [("yep", "Kottirth", "Nanded")]
    assert confirmed.json()["missing_fields"][0] == "urgency"
    assert (
        fields_from_address({**address, "state_district": "Pune District"}, {"Nanded"})
        == {}
    )


def test_location_correction_uses_place_in_same_reply(setup, monkeypatch):
    client, _, _ = setup

    def extract(draft, question, text, categories, cid):
        if text.startswith("No"):
            return Extraction(changes=[Change(field="locality", value="Vishnupuri")])
        return Extraction(
            changes=[
                Change(field="description", value="Burst water pipe"),
                Change(field="locality", value="Old Mondha"),
                Change(field="urgency", value="high"),
            ]
        )

    monkeypatch.setattr(conversation, "extract", extract)
    monkeypatch.setattr(
        conversation,
        "resolve_place",
        lambda place, talukas: {"locality": place, "taluka": "Nanded"},
    )
    monkeypatch.setattr(
        conversation, "interpret_location_reply", lambda *_: "change"
    )
    monkeypatch.setattr(
        conversation.settings, "google_maps_api_key", SecretStr("test")
    )
    first = client.post(
        "/api/intake/messages", json=payload("Burst pipe near Old Mondha")
    ).json()
    assert first["missing_fields"][0] == "location_confirmation"
    reply = client.post(
        "/api/intake/messages",
        json=payload("No, it is near Vishnupuri", 2, first["session_id"]),
    )
    assert reply.status_code == 200, reply.text
    corrected = reply.json()
    assert corrected["draft"]["locality"] == "Vishnupuri"
    assert corrected["draft"]["taluka"] == "Nanded"
    assert corrected["missing_fields"][0] == "location_confirmation"


def test_general_rag_followup_and_grievance_resume(setup, monkeypatch):
    client, db, _ = setup
    queries = []

    def answer(_, query, language):
        queries.append(query)
        return "Cited water charter excerpt"

    monkeypatch.setattr(conversation.registration, "answer_information", answer)

    def extract(*args):
        return Extraction(changes=[Change(field="description", value="Road damaged")])

    monkeypatch.setattr(conversation, "extract", extract)
    path = "/api/intake/messages"
    grievance = client.post(path, json=payload("Road damaged")).json()
    sid = grievance["session_id"]
    for index, question in enumerate(
        ("How do I apply for a water connection?", "And fees?"), start=2
    ):
        turn = client.post(path, json=payload(question, index, sid)).json()
        assert turn["assistant_message"] == "Cited water charter excerpt"
        assert turn["draft"] == grievance["draft"]
        assert not turn["missing_fields"] and not turn["ready_to_confirm"]
    assert len(queries) == 2 and "water connection" in queries[1]
    assert client.post(path, json=payload("And fees?", 3, sid)).status_code == 200
    assert len(queries) == 2
    result = client.post(path, json=payload("Can you repair the road?", 4, sid)).json()
    assert result["missing_fields"][0] == "locality"
    assert len(queries) == 2


def test_indirect_information_request_ignores_complaint_fields(setup, monkeypatch):
    client, _, _ = setup
    monkeypatch.setattr(
        conversation,
        "extract",
        lambda *_: Extraction(
            changes=[], information_query="How can I pay property tax?"
        ),
    )
    monkeypatch.setattr(
        conversation.registration,
        "answer_information",
        lambda *_: "Tax charter, page 2",
    )
    response = client.post(
        "/api/intake/messages", json=payload("Property tax payment guidelines")
    )
    assert response.json()["assistant_message"] == "Tax charter, page 2"
    assert not response.json()["draft"]["description"]
