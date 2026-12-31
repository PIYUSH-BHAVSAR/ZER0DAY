from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.core.auth import AuthUnavailable, InvalidSession, settings, verify
from app.core.permissions import can_view_department, has_role, owns
from app.main import app
from app.schemas.auth import Grant, Principal


def test_auth_missing():
    with TestClient(app) as c:
        for url in ("/api/auth/me", "/api/auth/contact"):
            res = c.get(url)
            assert res.status_code == 401
            assert res.json()["correlation_id"] == res.headers["x-correlation-id"]
            assert res.headers["cache-control"] == "no-store"


@pytest.fixture
def provider(monkeypatch):
    monkeypatch.setattr(settings, "supabase_url", "https://test.supabase.co")
    monkeypatch.setattr(settings, "supabase_publishable_key", SecretStr("test"))

    def respond(status, body):
        def get(url, **kw):
            assert url == "https://test.supabase.co/auth/v1/user"
            assert kw["headers"]["Authorization"] == "Bearer example"
            assert not kw["follow_redirects"]
            return httpx.Response(status, json=body)

        monkeypatch.setattr(httpx, "get", get)

    return respond


@pytest.mark.parametrize(
    "status,error",
    [
        (401, InvalidSession),
        (403, InvalidSession),
        (503, AuthUnavailable),
        (200, AuthUnavailable),
    ],
)
def test_fail_closed(provider, status, error):
    provider(status, {})
    with pytest.raises(error):
        verify("example")


def test_untrusted_metadata(provider):
    uid = uuid4()
    provider(
        200,
        {
            "id": str(uid),
            "is_anonymous": True,
            "user_metadata": {"role": "admin", "email_confirmed_at": "fake"},
            "email": "demo@example.invalid",
        },
    )
    actor = verify("example")
    assert actor.guest and actor.email is None and actor.subject == f"supabase:{uid}"


def test_resources_and_roles():
    actor = Principal(
        user_id=uuid4(),
        guest=False,
        grants=(
            Grant(role="officer", department_id="D001"),
            Grant(role="reviewer", department_id="D002"),
            Grant(role="super_admin", department_id=None),
        ),
    )
    assert owns(actor, actor.user_id) and not owns(actor, uuid4())
    assert has_role(actor, "super_admin") and not has_role(actor, "admin")
    assert can_view_department(actor, "D001", restricted=False)
    assert not can_view_department(actor, "D003", restricted=False)
    assert not can_view_department(actor, "D001", restricted=True)
    assert can_view_department(actor, "D002", restricted=True)
    assert not has_role(actor.model_copy(update={"guest": True}), "super_admin")
