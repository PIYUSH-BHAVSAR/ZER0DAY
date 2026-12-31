import hmac
import json
import os
from datetime import timedelta
from types import SimpleNamespace
from urllib.parse import parse_qs, urlparse
from uuid import UUID, uuid4

import pytest
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.api.channels import meta
from app.core.config import settings
from app.integrations.channels.whatsapp import cloud
from app.models.audit_outbox import Notification
from app.models.grievance import Grievance
from app.models.identity import CaseWhatsApp
from app.services.notifications import outbox, worker
from app.services.policy import registration

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="disposable database required"
)


def test_opt_in_and_updates(setup, monkeypatch):  # noqa: F811
    client, db, actor = setup
    monkeypatch.setattr(registration, "prepare", lambda *a: registration.Advice())
    monkeypatch.setattr(settings, "whatsapp_display_number", "15556669520")
    monkeypatch.setattr(settings, "whatsapp_business_account_id", "123")
    monkeypatch.setattr(settings, "whatsapp_phone_number_id", "456")
    monkeypatch.setattr(settings, "whatsapp_app_secret", SecretStr("test"))
    monkeypatch.setattr(settings, "whatsapp_live_since", None)
    monkeypatch.setattr(settings, "whatsapp_templates", "{}")
    monkeypatch.setattr(cloud, "configured", lambda: True)
    sent = []

    def send(number, content):
        sent.append((number, content))
        return SimpleNamespace(
            is_error=False, json=lambda: {"messages": [{"id": "fake"}]}
        )

    monkeypatch.setattr(cloud, "send_message", send)
    factory = sessionmaker(bind=db.get_bind(), join_transaction_mode="create_savepoint")
    monkeypatch.setattr(meta, "engine", lambda: db.get_bind())
    for module in (cloud, meta):
        monkeypatch.setattr(module, "Session", lambda _: factory())
    sid, rev, version = _build_complete_draft(client, db, monkeypatch, actor)
    receipt = client.post(
        f"/api/intake/sessions/{sid}/confirm",
        json=confirm_body(sid, rev, version, str(uuid4())),
    ).json()
    gid = UUID(receipt["grievance_id"])
    ref = db.get(Grievance, gid).reference
    db.commit()
    path = f"/api/citizen/cases/{ref}/whatsapp"
    assert client.get(path).json()["state"] == "off"
    phone = "9000000001"
    body = {"phone": phone, "consent": True}
    assert client.post(path, json={**body, "consent": False}).status_code == 422
    original = actor[0]
    actor[0] = type(original)(f"supabase:{uuid4()}", True)
    assert client.post(path, json=body).status_code == 404
    actor[0] = original
    url = client.post(path, json=body).json()["verification_url"]
    assert phone not in url
    command = parse_qs(urlparse(url).query)["text"][0]

    def inbound(sender, age=0, secret=b"test", message=command):
        value = {
            "metadata": {"phone_number_id": "456"},
            "messages": [
                {
                    "type": "text",
                    "id": "wamid.test",
                    "from": sender,
                    "timestamp": int(worker.now_utc().timestamp()) - age,
                    "text": {"body": message},
                }
            ],
        }
        raw = json.dumps(
            {
                "object": "whatsapp_business_account",
                "entry": [{"id": "123", "changes": [{"value": value}]}],
            }
        ).encode()
        return client.post(
            "/api/channels/whatsapp/meta/webhook",
            content=raw,
            headers={
                "X-Hub-Signature-256": "sha256="
                + hmac.digest(secret, raw, "sha256").hex()
            },
        ).status_code

    sender = "91" + phone
    assert inbound(sender, secret=b"bad") == 403
    assert inbound("919000000002") == 200
    assert inbound(sender, 601) == 200
    assert client.get(path).json()["state"] == "pending"
    assert inbound(sender) == inbound(sender) == 200
    assert client.get(path).json()["state"] == "verified"
    assert client.post(path, json=body).status_code == 409

    def update():
        outbox.publish(db, db.get(Grievance, gid), "PROGRESS")
        db.commit()

    def drain():
        return worker.drain(
            factory,
            cloud.WhatsAppDelivery(db.get_bind()),
            channels=["whatsapp"],
            case_only=True,
        )

    update()
    assert drain() == 2
    assert len(sent) == 2
    assert all(num == sender and ref in data["text"]["body"] for num, data in sent)
    db.get(CaseWhatsApp, gid).verified_at = worker.now_utc() - timedelta(days=2)
    db.commit()
    monkeypatch.setattr(
        settings,
        "whatsapp_templates",
        json.dumps({"CASE_UPDATE": dict.fromkeys(["en", "mr", "hi"], "approved")}),
    )
    update()
    assert drain() == 1
    template = sent[-1][1]["template"]
    assert template["name"] == "approved"
    assert template["components"][0]["parameters"][0]["text"] == ref
    update()
    assert inbound(sender, message="STOP UPDATES") == 200
    assert client.get(path).json()["state"] == "off"
    assert drain() == 0
    url = client.post(path, json=body).json()["verification_url"]
    assert inbound(sender, message=parse_qs(urlparse(url).query)["text"][0]) == 200
    assert client.get(path).json()["state"] == "verified"
    assert client.delete(path).json()["state"] == "off"
    update()
    assert drain() == 0
    assert all(
        phone not in str(row.payload) for row in db.scalars(select(Notification))
    )
