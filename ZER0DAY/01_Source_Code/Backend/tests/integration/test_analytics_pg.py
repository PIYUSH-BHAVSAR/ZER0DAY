import os
from uuid import UUID, uuid4

import pytest
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.agents.decision.agent import Proposal, Task
from app.api.dependencies import current_user
from app.core.auth import Identity
from app.main import app
from app.models.grievance import Grievance
from app.models.policy import CategoryPolicy
from app.schemas.auth import Grant, Principal
from app.services.policy import registration

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable PostgreSQL"
)


def test_analytics_and_public_privacy(setup, monkeypatch):  # noqa: F811
    client, db, actor = setup
    assert client.get("/api/admin/analytics").status_code == 403
    assert client.get("/api/super-admin/health").status_code == 403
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
    ids = []
    for _ in range(3):
        actor[0] = Identity(f"supabase:{uuid4()}", True)
        sid, revision, version = _build_complete_draft(client, db, monkeypatch, actor)
        response = client.post(
            f"/api/intake/sessions/{sid}/confirm",
            json=confirm_body(sid, revision, version, str(uuid4())),
        )
        assert response.status_code == 200, response.text
        ids.append(UUID(response.json()["grievance_id"]))
        if len(ids) < 3:
            assert client.get("/api/public/stats").json()["visible_issues"] == 0
    stats = client.get("/api/public/stats").json()
    assert stats["visible_issues"] == 3
    items = client.get("/api/public/grievances").json()["items"]
    assert len(items) == 1
    assert set(items[0]) == {"area", "category", "department", "status", "elapsed_days"}
    grievance = db.get(Grievance, ids[0])
    policy = db.get(
        CategoryPolicy, (grievance.original_version_id, grievance.original_category_id)
    )
    policy.sensitive = True
    policy.auto_resolution_allowed = False
    db.flush()
    assert client.get("/api/public/stats").json()["visible_issues"] == 0
    assert client.get("/api/public/grievances?page=0").status_code == 422
    admin = Principal(
        user_id=uuid4(), guest=False, grants=(Grant(role="admin", department_id=None),)
    )
    app.dependency_overrides[current_user] = lambda: admin
    try:
        metrics = client.get("/api/admin/analytics")
        assert metrics.status_code == 200, metrics.text
        assert metrics.json()["grievances"] == 3
        audit = client.get("/api/admin/audit-logs")
        assert audit.status_code == 200, audit.text
        assert audit.json()["total"] > 0
        assert "summary" not in audit.json()["items"][0]
        assert client.get("/api/super-admin/health").status_code == 403
        admin_paths = ["reviews", "policies/active", "sla-config", "escalations"]
        for path in admin_paths:
            res = client.get("/api/admin/" + path + "?page_size=1")
            assert res.status_code == 200, res.text
            assert len(res.json()["items"]) <= 1
        assert client.get("/api/admin/sla-config").json()["items"]
        for path in ("jobs", "audit-logs"):
            assert client.get("/api/super-admin/" + path).status_code == 403
        super_admin = Principal(
            user_id=uuid4(),
            guest=False,
            grants=(Grant(role="super_admin", department_id=None),),
        )
        app.dependency_overrides[current_user] = lambda: super_admin
        assert client.get("/api/super-admin/health").status_code == 200
        for path in admin_paths:
            assert client.get("/api/admin/" + path).status_code == 403
        logs = client.get("/api/super-admin/audit-logs").json()
        assert set(logs["items"][0]) == {"action", "timestamp", "result", "trace_id"}
        assert client.get("/api/super-admin/jobs").status_code == 200
    finally:
        app.dependency_overrides.pop(current_user, None)
