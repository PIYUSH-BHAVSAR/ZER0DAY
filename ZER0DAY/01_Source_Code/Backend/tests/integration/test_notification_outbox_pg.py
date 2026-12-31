import os
from datetime import timedelta
from uuid import UUID, uuid4

import pytest
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.agents.decision.agent import Proposal, Task
from app.core.auth import Identity
from app.models.audit_outbox import DeliveryAttempt, Event, Notification
from app.models.grievance import Grievance
from app.models.identity import ContactPreference
from app.schemas.notifications import DeliveryOutcome
from app.services.notifications import outbox, worker
from app.services.policy import registration

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable PostgreSQL"
)


def test_delivery_retry_and_dedup(setup, monkeypatch):  # noqa: F811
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
    now = worker.now_utc()
    db.add(
        ContactPreference(
            user_id=grievance.citizen_id,
            channel="whatsapp",
            destination="+910000000000",
            verified_at=now,
        )
    )
    db.flush()
    event = outbox.publish(db, grievance, "PROGRESS")
    outbox.enqueue(db, event, grievance, "PROGRESS")
    db.commit()
    factory = sessionmaker(
        bind=db.connection(), join_transaction_mode="create_savepoint"
    )

    class FailOnce:
        async def send(self, event):
            return DeliveryOutcome(
                event_id=event.event_id,
                status="FAILED",
                mode="SIMULATED",
                provider_ref=None,
                retryable=True,
                error_code="TEMPORARY",
            )

    assert worker.drain(factory, FailOnce(), now=now + timedelta(seconds=1)) == 1
    assert (
        worker.drain(
            factory, worker.SimulatedDelivery(), now=now + timedelta(minutes=2)
        )
        == 1
    )
    db.expire_all()
    notifications = db.scalars(
        select(Notification).where(Notification.event_id == event.id)
    ).all()
    assert len(notifications) == 1 and notifications[0].status == "SIMULATED"
    attempts = db.scalars(
        select(DeliveryAttempt).where(
            DeliveryAttempt.notification_id == notifications[0].id
        )
    ).all()
    assert len(attempts) == 2 and all(a.simulated for a in attempts)
    assert db.scalars(select(Event).where(Event.id == event.id)).one()
    revoked = outbox.publish(db, grievance, "REMINDER")
    db.delete(db.get(ContactPreference, grievance.citizen_id))
    db.commit()
    assert (
        worker.drain(
            factory, worker.SimulatedDelivery(), now=now + timedelta(minutes=3)
        )
        == 0
    )
    db.expire_all()
    assert (
        db.scalar(
            select(Notification.status).where(Notification.event_id == revoked.id)
        )
        == "CANCELLED"
    )
