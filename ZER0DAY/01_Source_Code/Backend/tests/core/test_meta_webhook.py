import hashlib
import hmac
import json

from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.api.channels import meta
from app.core.config import settings
from app.main import app


def test_meta_verification_and_signature(monkeypatch):
    monkeypatch.setattr(settings, "whatsapp_verify_token", SecretStr("test-verify"))
    monkeypatch.setattr(settings, "whatsapp_app_secret", SecretStr("test-secret"))
    monkeypatch.setattr(settings, "whatsapp_token", SecretStr("test-token"))
    monkeypatch.setattr(settings, "whatsapp_phone_number_id", "123456789")
    monkeypatch.setattr(settings, "whatsapp_business_account_id", "987654321")
    monkeypatch.setattr(settings, "whatsapp_provider", "meta_cloud")
    monkeypatch.setattr(settings, "mock_integrations", False)
    received = []
    monkeypatch.setattr(meta, "process_payload", received.append)
    payload = json.dumps({"object": "whatsapp_business_account", "entry": []}).encode()
    signature = (
        "sha256=" + hmac.new(b"test-secret", payload, hashlib.sha256).hexdigest()
    )
    with TestClient(app) as client:
        path = "/api/channels/whatsapp/meta/webhook"
        response = client.get(
            path,
            params={
                "hub.mode": "subscribe",
                "hub.verify_token": "test-verify",
                "hub.challenge": "123",
            },
        )
        assert response.status_code == 200 and response.text == "123"
        assert (
            client.get(
                path, params={"hub.mode": "subscribe", "hub.verify_token": "wrong"}
            ).status_code
            == 403
        )
        assert client.post(path, content=payload).status_code == 403
        assert (
            client.post(
                path, content=payload, headers={"X-Hub-Signature-256": signature}
            ).status_code
            == 200
        )
    assert received == [json.loads(payload)]
