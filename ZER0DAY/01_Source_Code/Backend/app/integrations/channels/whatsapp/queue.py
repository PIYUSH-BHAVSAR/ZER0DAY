"""Process signed incoming messages outside the webhook request."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.config import settings
from app.integrations.channels.whatsapp import inbound
from app.models.audit_outbox import Job


def drain_incoming(engine, factory):
    if settings.mock_integrations:
        return
    for _ in range(20):
        now = datetime.now(timezone.utc)
        with factory() as db, db.begin():
            query = (
                select(Job)
                .where(
                    Job.kind == "WHATSAPP_INBOUND",
                    Job.status.in_(("PENDING", "PROCESSING")),
                    Job.due_at <= now,
                )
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
            job.due_at = now + timedelta(minutes=5)
            identifier, payload = job.id, dict(job.payload)
        success = False
        try:
            inbound.process(
                engine,
                payload["sender"],
                payload["id"],
                payload["text"],
                datetime.fromisoformat(payload["received_at"]),
            )
            success = True
        except Exception:
            pass
        with factory() as db, db.begin():
            job = db.get(Job, identifier, with_for_update=True)
            attempts = payload.get("attempts", 0) + 1
            if success:
                job.status = "COMPLETED"
                job.payload = {"attempts": attempts}
            elif attempts >= 4:
                job.status = "FAILED"
                job.payload = {"result": "PROCESSING_FAILED", "attempts": attempts}
            else:
                job.status = "PENDING"
                job.due_at = now + timedelta(minutes=2**attempts)
                job.payload = {**payload, "attempts": attempts}
