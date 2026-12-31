import os
from uuid import UUID, uuid4

import pytest
from sqlalchemy import select
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.api.dependencies import current_user
from app.main import app
from app.models.grievance import Grievance
from app.models.identity import RoleGrant, User
from app.models.policy import CategoryPolicy
from app.schemas.auth import Grant, Principal
from app.services import reviewer_pool
from app.services.policy import registration

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="disposable database required"
)


@pytest.mark.parametrize("restricted", [False, True])
def test_only_the_assigned_reviewer_can_handle_the_case(setup, monkeypatch, restricted):  # noqa: F811
    client, db, citizen = setup
    monkeypatch.setattr(registration, "prepare", lambda *_: registration.Advice())
    sid, rev, version = _build_complete_draft(client, db, monkeypatch, citizen)
    receipt = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, version, str(uuid4())),
    ).json()
    grievance = db.get(Grievance, UUID(receipt["grievance_id"]))
    assert grievance.status == "HUMAN_REVIEW"
    if restricted:
        category = db.get(CategoryPolicy, (grievance.version_id, grievance.category_id))
        category.auto_resolution_allowed = False
        category.sensitive = True
    reviewers = [User(subject="supabase:" + str(uuid4())) for _ in range(2)]
    db.add_all(reviewers)
    db.flush()
    assigned, other = [user.id for user in reviewers]
    db.add_all(RoleGrant(user_id=user.id, role="reviewer") for user in reviewers)
    db.commit()
    monkeypatch.setattr(reviewer_pool, "choice", lambda eligible: assigned)
    active = other

    def principal():
        db.commit()
        return Principal(
            user_id=active,
            guest=False,
            grants=(Grant(role="reviewer", department_id=None),),
        )

    app.dependency_overrides[current_user] = principal
    try:
        path = "/api/department/reviews"
        assert client.get(path).json()["items"] == []
        active = assigned
        response = client.get(path)
        assert response.status_code == 200, response.text
        (entry,) = response.json()["items"]
        assert entry["reference"] == receipt["reference"]
        assert str(assigned) not in response.text and str(other) not in response.text
        assert entry["restricted"] is restricted
        assert entry["can_route"] is not restricted
        route = f"{path}/{entry['review_id']}/decision"
        decision = dict(
            revision=entry["revision"],
            action="APPROVE_ROUTING",
            reason="Review complete",
        )
        active = other
        assert client.post(route, json=decision).status_code == 404
        active = assigned
        result = client.post(route, json=decision)
        if restricted:
            assert result.status_code == 403
            assert entry["description"] is None and entry["reason"] is None
            ack = client.post(
                f"{path}/{entry['grievance_id']}/acknowledge",
                json={"revision": entry["revision"], "reason": "Review recorded"},
            )
            assert ack.status_code == 200, ack.text
            assert (
                db.scalar(select(Grievance.status).where(Grievance.id == grievance.id))
                == "HUMAN_REVIEW"
            )
        else:
            assert result.status_code == 200, result.text
        assert client.get(path).json()["items"] == []
    finally:
        app.dependency_overrides.pop(current_user, None)
