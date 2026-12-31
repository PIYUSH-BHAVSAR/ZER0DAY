import os
from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import UUID, uuid4

import pytest
from sqlalchemy import select
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.api.dependencies import current_user
from app.main import app
from app.models.audit_outbox import AuditLog, DeliveryAttempt, Event, Job, Notification
from app.models.identity import User
from app.models.policy import CategoryPolicy
from app.schemas.auth import Grant, Principal
from app.services.policy import registration

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="disposable database required"
)


def test_operations(setup, monkeypatch):  # noqa: F811
    client, db, actor = setup
    monkeypatch.setattr(registration, "prepare", lambda *a: registration.Advice())
    monkeypatch.setattr(registration, "current_trace_id", lambda: "a" * 32)
    sid, rev, version = _build_complete_draft(client, db, monkeypatch, actor)
    receipt = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, version, str(uuid4())),
    ).json()
    gid = UUID(receipt["grievance_id"])
    u = User(subject="supabase:" + str(uuid4()))
    db.add(u)
    event = Event(grievance_id=gid, event_type="REGISTERED", payload={})
    db.add(event)
    db.flush()
    n = Notification(
        event_id=event.id,
        recipient_ref=str(u.id),
        channel="email",
        language="en",
        status="FAILED",
        payload={},
    )
    j = Job(
        job_key=str(uuid4()),
        kind="SLA_NOTIFICATION",
        due_at=datetime.now(timezone.utc),
        status="FAILED",
        payload={"grievance_id": str(gid), "kind": "DELAY"},
    )
    db.add_all([n, j])
    db.flush()
    db.add(
        DeliveryAttempt(
            notification_id=n.id, attempt=1, simulated=True, outcome="FAILED"
        )
    )
    uid, nid, jid = u.id, n.id, j.id
    db.commit()

    def role(r):
        def principal():
            db.commit()
            return Principal(
                user_id=uid, guest=False, grants=(Grant(role=r, department_id=None),)
            )

        app.dependency_overrides[current_user] = principal

    a = "/api/admin/"
    t = "/api/super-admin/"
    assert client.get(a + "performance").status_code == 403
    role("admin")
    assert client.get(t + "notifications").status_code == 403

    def decision(action):
        row = client.get(a + "reviews").json()["items"][0]
        path = a + "reviews/" + row["review_id"] + "/decision"
        data = dict(action=action, revision=row["revision"], reason="Verified fixture")
        result = client.post(path, json=data)
        assert result.status_code == 200, result.text
        assert client.post(path, json=data).status_code == 409

    row = client.get(a + "reviews").json()["items"][0]
    category = db.scalar(
        select(CategoryPolicy).where(CategoryPolicy.category_id == "C001")
    )
    category.sensitive = True
    category.auto_resolution_allowed = False
    assert client.get(a + "reviews").json()["items"][0]["review_id"] is None
    assert (
        client.post(
            a + "reviews/" + row["review_id"] + "/decision",
            json=dict(
                action="APPROVE_ROUTING", revision=row["revision"], reason="Restricted"
            ),
        ).status_code
        == 403
    )
    category.sensitive = False
    decision("REJECT_PROPOSAL")
    decision("APPROVE_ROUTING")
    assert client.get(a + "performance").json()[0]["total"] == 1
    body = dict(
        category_id="C001",
        expected_version=version,
        department_id="D001",
        sla_days=9,
        priority="HIGH",
        required_fields=["duration"],
    )
    assert (
        client.post(a + "policies/validate", json={**body, "sla_days": 0}).status_code
        == 422
    )
    preview = client.post(a + "policies/validate", json=body).json()
    body["checksum"] = preview["checksum"]
    assert (
        client.post(a + "policies/apply", json={**body, "sla_days": 8}).status_code
        == 409
    )
    assert client.post(a + "policies/apply", json=body).status_code == 200
    assert client.post(a + "policies/apply", json=body).status_code == 409
    assert client.get(a + "sla-config").json()["items"][0]["sla_days"] == 9
    role("super_admin")
    assert client.post(a + "policies/apply", json=body).status_code == 403
    path = t + "jobs/" + str(jid) + "/retry"
    assert client.post(path).status_code == 200
    assert client.post(path).status_code == 409
    delivery = client.get(t + "notifications").json()["items"][0]
    assert "payload" not in delivery and "recipient_ref" not in delivery
    path = t + "notifications/" + str(nid)
    first = db.scalar(
        select(DeliveryAttempt).where(DeliveryAttempt.notification_id == nid)
    )
    first.outcome = "UNKNOWN"
    assert client.post(path, json=dict(action="retry", attempts=1)).status_code == 409
    first.outcome = "FAILED"
    for action in ("retry", "cancel"):
        assert (
            client.post(path, json=dict(action=action, attempts=1)).status_code == 200
        )
        assert (
            client.post(path, json=dict(action=action, attempts=1)).status_code == 409
        )
    activity = next(
        row
        for row in client.get(t + "agents/executions").json()["items"]
        if row["action"] == "REGISTRATION_DECISION"
    )
    monkeypatch.setattr("app.integrations.observability.tracing.tracer", lambda: None)
    trace = client.get(t + "agents/executions/" + activity["id"] + "/trace")
    assert trace.status_code == 200 and trace.json()["spans"] == []

    entry = db.get(AuditLog, UUID(activity["id"]))
    assert entry.trace_id == "a" * 32
    span = SimpleNamespace(
        name="test",
        type="GENERATION",
        trace_id=entry.trace_id,
        usage_details={"total": 22},
        start_time=entry.created_at,
        end_time=entry.created_at,
        total_cost=0.01,
        input="private-input",
    )
    batch = SimpleNamespace(data=[span], meta=SimpleNamespace(cursor=None))
    api = SimpleNamespace(observations=SimpleNamespace(get_many=lambda **kwargs: batch))
    monkeypatch.setattr(
        "app.integrations.observability.tracing.tracer",
        lambda: SimpleNamespace(api=api),
    )
    trace = client.get(t + "agents/executions/" + activity["id"] + "/trace")
    assert trace.json()["spans"][0]["tokens"] == 22
    assert "private-input" not in trace.text
