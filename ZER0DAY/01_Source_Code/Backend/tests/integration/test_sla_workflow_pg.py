import os
from datetime import timedelta
from uuid import UUID, uuid4

import pytest
from sqlalchemy import select
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.agents.decision.agent import Proposal, Task
from app.core.auth import Identity
from app.core.config import settings
from app.models.audit_outbox import Job
from app.models.escalation import Escalation, SlaAlert
from app.models.feedback import Feedback
from app.models.grievance import Grievance
from app.models.history import HistoricalGrievance
from app.models.identity import RoleGrant, User
from app.models.policy import SeedBatch
from app.services.escalation import service
from app.services.escalation.disputes import reopen_dispute
from app.services.policy import registration
from app.services.sla import demo_clock
from app.services.sla.prediction import SlaRules, predict

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable PostgreSQL"
)


def test_prediction_escalation_and_replay(setup, monkeypatch):  # noqa: F811
    client, db, actor = setup
    proposal = Proposal(
        category_id="C001",
        confidence=0.96,
        kind="field_work",
        sentiment="neutral",
        severity=3,
        urgency=3,
        affected_population=2,
        rationale="Synthetic issue",
        recommended_solution="Inspect",
        possible_cause=None,
        historical_ids=[],
        tasks=[
            Task(key="inspect", category_id="C001", action="Inspect", depends_on=[])
        ],
    )
    monkeypatch.setattr(
        registration,
        "prepare",
        lambda *args: registration.Advice(
            proposal=proposal, vector=[1.0] + [0.0] * 383
        ),
    )
    actor[0] = Identity(f"supabase:{uuid4()}", True)
    sid, revision, version = _build_complete_draft(client, db, monkeypatch, actor)
    response = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, revision, version, str(uuid4())),
    )
    assert response.status_code == 200
    grievance = db.get(Grievance, UUID(response.json()["grievance_id"]))
    from app.models.policy import CategoryPolicy

    category = db.get(CategoryPolicy, (grievance.version_id, grievance.category_id))
    for role in ("supervisor", "senior_officer"):
        user = User(subject=f"supabase:{uuid4()}")
        db.add(user)
        db.flush()
        db.add(
            RoleGrant(
                user_id=user.id,
                role=role,
                department_id=category.responsible_department_id,
            )
        )
    start = grievance.submitted_at
    grievance.due_at = grievance.baseline_due_at = start + timedelta(hours=48)
    grievance.facts = {
        **grievance.facts,
        "custom_fields": {"sla_demo_fixture": "synthetic"},
    }
    batch = SeedBatch(checksum=str(uuid4()), source="synthetic SLA test", counts={})
    db.add(batch)
    db.flush()
    for _ in range(5):
        db.add(
            HistoricalGrievance(
                grievance_id=str(uuid4()),
                version_id=grievance.version_id,
                batch_id=batch.id,
                complaint_text="Synthetic test",
                category_id=grievance.category_id,
                category=category.category,
                subcategory=category.subcategory,
                department_id=category.responsible_department_id,
                broad_location_taluka="Test",
                broad_location_locality="Test",
                submission_date=start.date(),
                resolution_date=start.date() + timedelta(days=3),
                status="Resolved",
                citizen_feedback="test",
                priority="LOW",
                sla_days=2,
                sensitive=False,
                identity_hiding=False,
                resolution_actor="test",
                ai_auto_closed=False,
                data_origin="synthetic",
            )
        )
    db.flush()
    estimate = predict(db, grievance, start + timedelta(hours=35), SlaRules())
    assert estimate.scope == "category" and estimate.samples == 5
    assert estimate.historical_days == 3
    ids = [grievance.id]

    def scan_at(hours):
        return service.scan(
            db, start + timedelta(hours=hours), "test", ids, simulated=True
        )

    assert scan_at(35)["alerts"] == 1
    assert scan_at(35)["alerts"] == 0
    assert scan_at(49)["escalated"] == 1
    assert grievance.escalation_level == 1
    assert scan_at(49)["escalated"] == 0
    assert scan_at(74)["escalated"] == 1
    assert scan_at(99)["intervention"] == 1
    assert grievance.status == "HUMAN_REVIEW"
    assert (
        len(
            db.scalars(
                select(Escalation).where(Escalation.grievance_id == grievance.id)
            ).all()
        )
        == 3
    )
    assert db.scalars(
        select(SlaAlert).where(SlaAlert.grievance_id == grievance.id)
    ).all()
    assert db.scalars(select(Job).where(Job.kind == "SLA_NOTIFICATION")).all()
    monkeypatch.setattr(settings, "app_env", "development")
    monkeypatch.setattr(settings, "demo_mode", True)
    assert demo_clock.advance(db, ids, 1, "test")["offset_hours"] == 1
    assert demo_clock.advance(db, ids, 2, "test")["offset_hours"] == 3
    grievance.status = "CLOSED"
    feedback = Feedback(
        grievance_id=grievance.id, event_key=str(uuid4()), decision="DISPUTED"
    )
    db.add(feedback)
    db.flush()
    assert (
        reopen_dispute(
            db, grievance.id, feedback.id, start + timedelta(hours=100), "test"
        )
        == "HUMAN_REVIEW"
    )
    assert (
        reopen_dispute(
            db, grievance.id, feedback.id, start + timedelta(hours=100), "test"
        )
        == "REPLAY"
    )
