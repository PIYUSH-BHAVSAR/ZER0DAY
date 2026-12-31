import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.api.dependencies import authenticated, session
from app.core.auth import Identity, InvalidSession
from app.core.database import postgres_url
from app.main import app
from app.models.conversation import ConversationSession
from app.models.grievance import Grievance
from app.models.identity import ChannelLink, RoleGrant, TrackingAccess, User
from app.models.policy import CategoryPolicy, Department, PolicyVersion
from app.services.identity import (
    AccessDenied,
    issue_tracking,
    linked_citizen,
    principal,
    revoke_tracking,
    tracking_case,
)

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="requires disposable DB"
)


@pytest.fixture
def db():
    engine = create_engine(postgres_url(os.environ["HF_TEST_DATABASE_URL"]))
    with engine.connect() as conn:
        transaction = conn.begin()
        with Session(conn, join_transaction_mode="create_savepoint") as db:
            try:
                yield db
            finally:
                app.dependency_overrides.clear()
                transaction.rollback()
    engine.dispose()


def test_api(db):
    identity = Identity("supabase:" + str(uuid4()), True)
    app.dependency_overrides[authenticated] = lambda: identity
    app.dependency_overrides[session] = lambda: db
    with TestClient(app) as c:
        url = "/api/auth/contact"
        me = c.get("/api/auth/me").json()
        assert me["guest"] and not me["grants"]
        assert c.get(url).json() is None
        pref = {"channel": "email", "destination": "x@example.invalid", "consent": True}
        for extra in ({"role": "admin"}, {"consent": False}, {"destination": "bad"}):
            r = c.put(url, json=pref | extra)
            assert r.status_code == 422 and "example.invalid" not in r.text
        assert c.put(url, json=pref).json() == {"channel": "email", "verified": False}
        user = db.scalar(select(User).where(User.subject == identity.subject))
        db.add(RoleGrant(user_id=user.id, role="admin"))
        db.commit()
        assert c.get("/api/auth/me").json() == me
        original = identity
        identity = Identity("supabase:" + str(uuid4()), True)
        assert c.get(url).json() is None
        assert c.delete(url).status_code == 204
        identity = Identity(original.subject, False, email=pref["destination"])
        assert c.get("/api/auth/me").json()["grants"] == [
            {"role": "admin", "department_id": None}
        ]
        assert not c.get(url).json()["verified"]
        assert c.put(url, json=pref).json()["verified"]
        assert not c.put(url, json=pref | {"destination": "z@example.invalid"}).json()[
            "verified"
        ]
        assert c.delete(url).status_code == 204 and c.get(url).json() is None
        user.active = False
        db.commit()
        assert c.get("/api/auth/me").status_code == 403


def test_links_and_private_tracking(db):
    actor = principal(db, Identity("supabase:" + str(uuid4()), True))
    other = principal(db, Identity("supabase:" + str(uuid4()), True))
    now = datetime.now(timezone.utc)
    db.add(
        ChannelLink(
            user_id=actor.user_id, provider="ivr", subject="test", verified_at=now
        )
    )
    with pytest.raises(InvalidSession):
        linked_citizen(db, "ivr", "test", ownership_verified=False)
    assert (
        linked_citizen(db, "ivr", "test", ownership_verified=True).user_id
        == actor.user_id
    )
    db.add(
        Department(
            department_id="test",
            department_name="demo",
            service_scope="demo",
            jurisdiction_type="demo",
            jurisdiction_mapping="demo",
            contact_email_demo="demo",
            contact_channel="demo",
            mock_webhook_id="demo",
            is_real_contact=False,
            notes="demo",
        )
    )
    policy = PolicyVersion(
        sequence=999, checksum="test", active=False, configuration={}
    )
    draft = ConversationSession(
        citizen_id=actor.user_id,
        language="en",
        channel="web",
        draft={},
        schema_version=1,
        revision=1,
    )
    db.add_all([policy, draft])
    db.flush()
    db.add(
        CategoryPolicy(
            version_id=policy.id,
            required_fields=[],
            category_id="test",
            category="demo",
            subcategory="demo",
            responsible_department_id="test",
            responsible_department="demo",
            default_assignee="test",
            sla_days=1,
            sensitive=False,
            identity_hiding=False,
            default_priority="LOW",
            auto_resolution_allowed=False,
            policy_note="test",
        )
    )
    db.flush()
    case = Grievance(
        reference="DEMO",
        citizen_id=actor.user_id,
        session_id=draft.id,
        client_submission_id=uuid4(),
        payload_hash="demo",
        version_id=policy.id,
        category_id="test",
        original_version_id=policy.id,
        original_category_id="test",
        facts={},
        priority="LOW",
        priority_inputs={},
        status="REGISTERED",
        baseline_due_at=now,
        due_at=now,
        escalation_level=0,
        revision=1,
    )
    db.add(case)
    db.flush()
    with pytest.raises(AccessDenied):
        issue_tracking(db, other, case.id)
    old = issue_tracking(db, actor, case.id)
    token = issue_tracking(db, actor, case.id)
    for invalid in (old, case.reference):
        with pytest.raises(InvalidSession):
            tracking_case(db, invalid)
    assert tracking_case(db, token) == case.id
    db.get(TrackingAccess, case.id).expires_at = now - timedelta(days=1)
    with pytest.raises(InvalidSession):
        tracking_case(db, token)
    token = issue_tracking(db, actor, case.id)
    revoke_tracking(db, case.id)
    with pytest.raises(InvalidSession):
        tracking_case(db, token)


def test_role_lifecycle(db):
    from app.core.permissions import has_role
    from app.models.audit_outbox import AuditLog
    from scripts.staff import change_grant

    uid = uuid4()
    staff = Identity(f"supabase:{uid}", False, email="staff@example.invalid")
    assert not principal(db, staff).grants
    with pytest.raises(ValueError):
        change_grant(db, uid, "officer", None, revoke=False)
    assert change_grant(db, uid, "admin", None, revoke=False)
    assert not change_grant(db, uid, "admin", None, revoke=False)
    assert has_role(principal(db, staff), "admin")
    assert not principal(db, Identity(staff.subject, False)).grants
    assert change_grant(db, uid, "admin", None, revoke=True)
    assert not principal(db, staff).grants
    assert set(
        db.scalars(
            select(AuditLog.action).where(AuditLog.rule == "operator_provisioning")
        )
    ) == {"grant_role", "revoke_role"}
