"""Exercise grouping through confirmation against a disposable PostgreSQL database."""

import os
from uuid import uuid4

import pytest
from sqlalchemy import func, select
from test_intake import _build_complete_draft, confirm_body

from app.core.auth import Identity
from app.models.grievance import Grievance, GrievanceEmbedding
from app.models.incident import Incident
from app.services.policy import registration

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable PostgreSQL"
)
pytest_plugins = ("test_intake",)


def test_three_citizens_share_incident_and_retry_is_idempotent(setup, monkeypatch):
    from app.agents.decision.agent import Proposal, Task

    client, db, actor = setup
    proposal = Proposal(
        category_id="C001", confidence=0.96, kind="field_work", sentiment="neutral",
        severity=3, urgency=3, affected_population=2, rationale="Synthetic road issue",
        recommended_solution="Inspect road", possible_cause=None, historical_ids=[],
        tasks=[Task(key="inspect", category_id="C001", action="Inspect", depends_on=[])],
    )
    monkeypatch.setattr(registration, "prepare", lambda *args: registration.Advice(
        proposal=proposal, vector=[1.0] + [0.0] * 383
    ))
    ids = []
    for _ in range(3):
        actor[0] = Identity(f"supabase:{uuid4()}", True)
        sid, revision, version = _build_complete_draft(client, db, monkeypatch, actor)
        body = confirm_body(sid, revision, version, str(uuid4()))
        path = f"/api/intake/sessions/{sid}/confirm"
        response = client.post(path, json=body)
        assert response.status_code == 200, response.text
        ids.append(response.json()["grievance_id"])
        assert client.post(path, json=body).json()["grievance_id"] == ids[-1]
    assert len(set(ids)) == 3
    assert db.scalar(select(func.count()).select_from(Incident)) == 1
    assert db.scalar(select(func.count()).select_from(GrievanceEmbedding)) == 3
    assert len(set(db.scalars(select(Grievance.incident_id)))) == 1
