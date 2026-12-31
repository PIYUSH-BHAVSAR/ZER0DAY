"""A signed inbound message proves control of the number entered on the web."""

import re
import secrets
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from uuid import uuid4

from sqlalchemy import select, update

from app.models.audit_outbox import Event, Notification
from app.models.grievance import Grievance
from app.models.identity import CaseWhatsApp
from app.services.notifications.outbox import enqueue


def digest(sender, code):
    return sha256(f"{sender}:{code}".encode()).digest()


def cancel(db, sub):
    if not sub:
        return
    db.execute(
        update(Notification)
        .where(
            Notification.payload["subscription_id"].astext == str(sub.subscription_id),
            Notification.status.in_(("PENDING", "RETRY", "FAILED")),
        )
        .values(status="CANCELLED", next_attempt_at=None)
    )
    db.delete(sub)
    db.flush()


def begin(db, g, sender):
    old = db.get(CaseWhatsApp, g.id, with_for_update=True)
    if old and old.verified_at:
        raise ValueError("Turn off the current subscription first.")
    cancel(db, old)
    now = datetime.now(timezone.utc)
    code = secrets.token_urlsafe(24)
    db.add(
        CaseWhatsApp(
            grievance_id=g.id,
            subscription_id=uuid4(),
            challenge=digest(sender, code),
            consented_at=now,
            expires_at=now + timedelta(minutes=10),
        )
    )
    return code


def handle(db, sender, text, received_at):
    command = text.strip()
    now = datetime.now(timezone.utc)
    if command.upper() in {"STOP", "STOP UPDATES"}:
        for sub in db.scalars(
            select(CaseWhatsApp)
            .where(
                CaseWhatsApp.destination == sender,
                CaseWhatsApp.verified_at <= received_at,
            )
            .with_for_update()
        ).all():
            cancel(db, sub)
        return True
    if not command.upper().startswith("NCC VERIFY"):
        return False
    match = re.fullmatch(r"NCC VERIFY ([a-zA-Z0-9_-]{32})", command)
    if not match or not timedelta(seconds=-30) <= now - received_at < timedelta(
        minutes=10
    ):
        return True
    hashed = digest(sender, match[1])
    gid = db.scalar(
        select(CaseWhatsApp.grievance_id).where(CaseWhatsApp.challenge == hashed)
    )
    if not gid:
        return True
    g = db.get(Grievance, gid, with_for_update=True)
    sub = db.get(CaseWhatsApp, gid, with_for_update=True)
    if (
        not sub
        or sub.challenge != hashed
        or sub.expires_at <= now
        or received_at < sub.consented_at - timedelta(seconds=30)
    ):
        return True
    sub.destination = sender
    sub.verified_at = min(received_at, now)
    sub.challenge = sub.expires_at = None
    db.flush()
    kind = {
        "CLOSED": "CLOSED",
        "AWAITING_CONFIRMATION": "RESOLUTION_REPORTED",
        "IN_PROGRESS": "PROGRESS",
        "ASSIGNED": "ASSIGNED",
        "ESCALATED": "ESCALATED",
    }.get(g.status, "REGISTERED")
    event = Event(grievance_id=g.id, event_type="WHATSAPP_VERIFIED", payload={})
    db.add(event)
    enqueue(db, event, g, kind)
    return True
