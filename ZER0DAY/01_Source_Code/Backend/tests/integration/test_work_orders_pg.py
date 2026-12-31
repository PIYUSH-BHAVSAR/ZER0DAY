import os
from uuid import uuid4

import pytest
from sqlalchemy import select
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.agents.decision.agent import Proposal, Task
from app.core.auth import Identity
from app.models.identity import User
from app.models.policy import Department
from app.models.work_order import TaskDependency, WorkOrder
from app.schemas.auth import Grant, Principal
from app.services.identity import AccessDenied
from app.services.policy import registration
from app.services.work_orders import coordination

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable PostgreSQL"
)


def test_plan_dependencies_and_transfer_loop(setup, monkeypatch):  # noqa: F811
    client, db, actor = setup
    proposal = Proposal(
        category_id="C001",
        confidence=0.96,
        kind="field_work",
        sentiment="neutral",
        severity=3,
        urgency=3,
        affected_population=2,
        rationale="Synthetic road issue",
        recommended_solution="Inspect road",
        possible_cause=None,
        historical_ids=[],
        tasks=[
            Task(key="inspect", category_id="C001", action="Inspect", depends_on=[]),
            Task(
                key="repair",
                category_id="C001",
                action="Repair",
                depends_on=["inspect"],
            ),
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
    body = confirm_body(sid, revision, version, str(uuid4()))
    response = client.post(f"/api/intake/sessions/{sid}/confirm", json=body)
    assert response.status_code == 200, response.text
    orders = {order.task_key: order for order in db.scalars(select(WorkOrder))}
    assert set(orders) == {"inspect", "repair"}
    assert orders["inspect"].status == "READY"
    assert orders["repair"].status == "BLOCKED"
    assert orders["repair"].due_at > orders["inspect"].due_at
    assert len(list(db.scalars(select(TaskDependency)))) == 1
    department = orders["inspect"].department_id
    staff = Principal(
        user_id=orders["inspect"].incident_id,
        guest=False,
        grants=(Grant(role="officer", department_id=department),),
    )
    with pytest.raises(AccessDenied):
        coordination.transition(
            db,
            Principal(user_id=uuid4(), guest=True),
            orders["inspect"].id,
            1,
            "IN_PROGRESS",
            "test",
        )
    with pytest.raises(coordination.WorkConflict):
        coordination.transition(
            db, staff, orders["repair"].id, 1, "IN_PROGRESS", "test"
        )
    coordination.transition(db, staff, orders["inspect"].id, 1, "IN_PROGRESS", "test")
    assert orders["inspect"].status == "IN_PROGRESS"
    owner = User(subject=f"supabase:{uuid4()}")
    db.add(owner)
    db.flush()
    source = db.get(Department, department)
    other_id = "TEST-" + uuid4().hex
    db.add(
        Department(
            department_id=other_id,
            department_name="Test department",
            service_scope=source.service_scope,
            jurisdiction_type=source.jurisdiction_type,
            jurisdiction_mapping=source.jurisdiction_mapping,
            contact_email_demo="demo@example.org",
            contact_channel="demo",
            mock_webhook_id="test",
            is_real_contact=False,
            notes="test",
        )
    )
    db.flush()
    order = orders["repair"]
    first = staff.model_copy(update={"user_id": owner.id})
    coordination.transfer(db, first, order.id, 1, other_id, "Wrong department", "test")
    second = Principal(
        user_id=owner.id,
        guest=False,
        grants=(Grant(role="officer", department_id=other_id),),
    )
    coordination.transfer(db, second, order.id, 2, department, "Return", "test")
    assert order.status == "SENIOR_REVIEW"
    assert order.department_id == other_id
    orders["inspect"].status = "COMPLETED"  # Simulate verified completion.
    coordination.release_dependents(db, orders["inspect"])
    assert order.status == "SENIOR_REVIEW"
