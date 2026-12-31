"""Isolated IVR v2 contract and bridge guard tests."""

from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.core.config import settings

from app.main import app
from app.schemas.auth import Principal
from app.schemas.intake import Draft
from app.services.intake.conversation import IntakeError
from app.services.ivr_v2.canonical_session_bridge import prepare
from app.services.ivr_v2.conversation import empty_state


def test_v2_route_requires_bearer(monkeypatch):
    monkeypatch.setattr(settings, "sarvam_ivr_api_token", SecretStr("test-ivr-token"))
    with TestClient(app) as client:
        response = client.post(
            "/api/channels/ivr/v2/webhook",
            json={"interaction_id": "call", "caller_id": "caller", "message_id": "turn", "message": "test", "language": "mr"},
        )
    assert response.status_code == 401


def test_state_is_compact_and_location_unverified():
    state = empty_state("mr")
    assert state["language"] == "mr"
    assert state["location_verified"] is False
    assert state["draft"]["locality"] is None
    assert set(state) == {"language", "spoken_location", "location_verified", "previous_question", "draft"}


def test_bridge_rejects_unverified_location_without_database():
    actor = Principal(user_id=uuid4(), guest=True)
    call = SimpleNamespace(citizen_id=actor.user_id, session_id=None, reviewed_revision=None, revision=1)
    state = empty_state("mr")
    db = SimpleNamespace(get=lambda model, identifier: SimpleNamespace(active=True))
    with pytest.raises(IntakeError) as error:
        prepare(db, actor, call, state, "review")
    assert error.value.code == "LOCATION_UNVERIFIED"


def test_canonical_draft_shape():
    state = empty_state("en")
    assert Draft.model_validate(state["draft"]).attachments == []
