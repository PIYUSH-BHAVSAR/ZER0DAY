import os
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from pydantic import SecretStr
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker
from test_intake import _build_complete_draft, confirm_body, setup  # noqa: F401

from app.core.auth import Identity
from app.core.config import settings
from app.integrations.channels import email
from app.models.audit_outbox import Notification
from app.services.notifications import worker
from app.services.policy import registration

pytestmark = pytest.mark.skipif(
    not os.getenv("HF_TEST_DATABASE_URL"), reason="disposable database required"
)


def test_verified_account_owns_cases_and_receives_one_review_email(setup, monkeypatch):  # noqa: F811
    client, db, actor = setup
    assert client.post("/api/citizen/cases/review-email").status_code == 403
    owner = Identity(f"supabase:{uuid4()}", False, email="citizen@example.test")
    actor[0] = owner
    assert client.post("/api/citizen/cases/review-email").json()["verified"]
    monkeypatch.setattr(registration, "prepare", lambda *_: registration.Advice())
    sid, rev, version = _build_complete_draft(client, db, monkeypatch, actor)
    payload = confirm_body(sid, rev, version, str(uuid4()))
    path = f"/api/intake/sessions/{sid}/confirm"
    receipt = client.post(path, json=payload).json()
    assert receipt["status"] == "HUMAN_REVIEW"
    assert (
        client.post(path, json=payload).json()["grievance_id"]
        == receipt["grievance_id"]
    )
    case_path = "/api/citizen/cases"
    assert [case["reference"] for case in client.get(case_path).json()] == [
        receipt["reference"]
    ]
    actor[0] = Identity(f"supabase:{uuid4()}", False, email="another@example.test")
    assert client.get(case_path).json() == []
    assert client.get(case_path + "/" + receipt["reference"]).status_code == 404
    actor[0] = owner

    for name, value in dict(
        smtp_host="smtp.example.test",
        smtp_user="demo",
        smtp_password=SecretStr("test"),
        smtp_from_email="relay@example.test",
        smtp_use_tls=True,
    ).items():
        monkeypatch.setattr(settings, name, value)
    smtp = MagicMock()
    relay = smtp.return_value.__enter__.return_value
    monkeypatch.setattr(email.smtplib, "SMTP", smtp)
    factory = sessionmaker(bind=db.get_bind(), join_transaction_mode="create_savepoint")
    monkeypatch.setattr(email, "Session", lambda _: factory())
    assert (
        worker.drain(
            factory,
            email.ReviewEmailDelivery(db.get_bind()),
            channels=["email"],
            template="HUMAN_REVIEW",
        )
        == 1
    )
    assert (
        worker.drain(
            factory,
            email.ReviewEmailDelivery(db.get_bind()),
            channels=["email"],
            template="HUMAN_REVIEW",
        )
        == 0
    )
    relay.starttls.assert_called_once()
    relay.send_message.assert_called_once()
    notice = relay.send_message.call_args.args[0]
    assert notice["To"] == owner.email
    assert receipt["reference"] in notice["Subject"]
    rows = db.scalars(
        select(Notification).where(
            Notification.payload["template"].astext == "HUMAN_REVIEW"
        )
    ).all()
    assert len(rows) == 1 and rows[0].status == "ACCEPTED"
    assert owner.email not in str(rows[0].payload)
