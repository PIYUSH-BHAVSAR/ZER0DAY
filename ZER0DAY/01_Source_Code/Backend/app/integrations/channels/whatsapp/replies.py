"""Deliver queued conversational replies inside Meta's service window."""

from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy import select

from app.core.config import settings
from app.integrations.channels.whatsapp.cloud import configured, send_message
from app.models.audit_outbox import Job


def drain_replies(factory):
    if settings.mock_integrations or not configured():
        return
    for _ in range(50):
        with factory() as db, db.begin():
            query = (
                select(Job)
                .where(Job.kind == "WHATSAPP_REPLY", Job.status == "PENDING")
                .order_by(Job.due_at)
                .limit(1)
                .with_for_update(skip_locked=True)
            )
            if settings.whatsapp_live_since:
                query = query.where(Job.due_at >= settings.whatsapp_live_since)
            job = db.scalar(query)
            if not job:
                return
            job.status = "PROCESSING"
            identifier, payload = job.id, dict(job.payload)
        status = "UNKNOWN"
        try:
            received = datetime.fromisoformat(payload["received_at"])
            now = datetime.now(timezone.utc)
            if not timedelta(0) <= now - received < timedelta(hours=24):
                status = "EXPIRED"
            else:
                response = send_message(
                    payload["sender"],
                    {"type": "text", "text": {"body": payload["text"]}},
                )
                status = "ACCEPTED" if response.is_success else "FAILED"
        except (httpx.HTTPError, ValueError, KeyError):
            pass
        with factory() as db, db.begin():
            job = db.get(Job, identifier)
            job.status = status
            # Drop message contents and phone number once dispatched.
            job.payload = {"result": status}
