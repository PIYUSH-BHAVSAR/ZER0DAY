"""Database-backed IVR flow; run only against an explicitly disposable database."""

import os
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.agents.intake.agent import Change, Extraction
from app.api.channels import ivr
from app.core.database import postgres_url
from app.main import app
from app.models.grievance import Grievance
from app.models.ivr import IVRCall, IVRTurn
from app.models.policy import CategoryPolicy, Department, PolicyVersion
from app.services.intake import conversation
from app.services.policy import registration
from scripts.seed import load

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable PostgreSQL"
)


def test_marathi_call_registration_and_retries(monkeypatch):
    engine = create_engine(postgres_url(os.environ["HF_TEST_DATABASE_URL"]))
    monkeypatch.setattr(ivr, "engine", lambda: engine)
    monkeypatch.setattr(ivr.settings, "sarvam_ivr_api_token", SecretStr("test-only-token"))
    monkeypatch.setattr(conversation.settings, "mock_integrations", False)
    monkeypatch.setattr(conversation.settings, "google_maps_api_key", SecretStr(""))
    monkeypatch.setattr(registration, "prepare", lambda *args, **kwargs: registration.Advice())
    values = {
        "पाणी गळते": ("description", "पाण्याची पाइपलाइन गळत आहे"),
        "बाजार परिसर": ("locality", "Demo Ward"),
        "नांदेड तालुका": ("taluka", "Nanded"),
        "तातडीची समस्या": ("urgency", "high"),
        "पाणी पुरवठा": ("category_id_suggestion", "C001"),
    }

    def extract(draft, question, message, categories, cid):
        field, value = values[message]
        return Extraction(changes=[Change(field=field, value=value)])

    monkeypatch.setattr(conversation, "extract", extract)
    with Session(engine) as db, db.begin():
        policy = db.scalar(select(PolicyVersion).where(PolicyVersion.active.is_(True)))
        if policy is None:
            policy = PolicyVersion(sequence=1, checksum="ivr-test", active=True, configuration={})
            db.add(policy)
            db.flush()
        departments, categories, _ = load()[0]
        category = next(row for row in categories if row["category_id"] == "C001")
        department_id = category["responsible_department_id"]
        if db.get(Department, department_id) is None:
            db.add(Department(**next(row for row in departments if row["department_id"] == department_id)))
            db.flush()
        if db.get(CategoryPolicy, (policy.id, "C001")) is None:
            db.add(CategoryPolicy(**category, version_id=policy.id, required_fields=[]))

    with Session(engine) as db:
        starting_calls = db.scalar(select(func.count()).select_from(IVRCall))
        starting_turns = db.scalar(select(func.count()).select_from(IVRTurn))
        starting_grievances = db.scalar(select(func.count()).select_from(Grievance))

    interaction = "test-call-" + uuid4().hex
    path = "/api/channels/ivr/webhook"
    headers = {"Authorization": "Bearer test-only-token"}

    def post(client, number, message, **changes):
        payload = dict(
            interaction_id=interaction,
            caller_id="synthetic-caller",
            message_id=f"turn-{number}",
            message=message,
            language="mr",
        )
        payload.update(changes)
        return client.post(path, json=payload, headers=headers)

    try:
        with TestClient(app) as client:
            first = post(client, 1, "पाणी गळते")
            assert first.status_code == 200, first.text
            session_id = first.json()["session_id"]
            assert first.json()["status"] == "collecting_details"
            assert post(client, 1, "पाणी गळते").json()["session_id"] == session_id
            assert post(client, 1, "बाजार परिसर").status_code == 409
            for number, message in enumerate(tuple(values)[1:], start=2):
                response = post(client, number, message)
                assert response.status_code == 200, response.text
                assert response.json()["session_id"] == session_id
            review = response.json()
            assert review["status"] == "awaiting_confirmation"
            assert "पाण्याची पाइपलाइन गळत आहे" in review["reply"]
            assert "C001" in review["reply"]
            receipt = post(client, 6, "हो")
            assert receipt.status_code == 200, receipt.text
            reference = receipt.json()["reference"]
            assert reference and reference.startswith("GRV-")
            assert post(client, 6, "हो").json()["reference"] == reference
            assert post(client, 7, "हो").json()["reference"] == reference
            with Session(engine) as db:
                assert db.scalar(select(func.count()).select_from(IVRCall)) == starting_calls + 1
                assert db.scalar(select(func.count()).select_from(IVRTurn)) == starting_turns + 7
                assert db.scalar(select(func.count()).select_from(Grievance)) == starting_grievances + 1
    finally:
        engine.dispose()
