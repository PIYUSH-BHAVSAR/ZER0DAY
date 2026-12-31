"""Leased outbox delivery through the existing DeliveryPort boundary."""

import asyncio
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from sqlalchemy import func, select

from app.core.config import settings
from app.integrations.observability.tracing import traced_step
from app.integrations.ports.channels import DeliveryPort
from app.models.audit_outbox import DeliveryAttempt, Event, Job, Notification
from app.models.grievance import Grievance
from app.models.identity import ContactPreference
from app.schemas.notifications import DeliveryEvent, DeliveryOutcome
from app.services.notifications.outbox import enqueue, render, scoped_destination

MAX_ATTEMPTS = 4
LEASE = timedelta(minutes=5)


def now_utc():
    return datetime.now(timezone.utc)


class SimulatedDelivery:
    """Local adapter. No message leaves the application."""

    async def send(self, event: DeliveryEvent) -> DeliveryOutcome:
        render(event.template, event.language)
        return DeliveryOutcome(
            event_id=event.event_id,
            status="DELIVERED",
            mode="SIMULATED",
            provider_ref=f"mock:{event.event_id}",
            retryable=False,
            error_code=None,
        )


def expand_sla_jobs(factory, now=None):
    now = now or now_utc()
    with factory() as db, db.begin():
        jobs = db.scalars(
            select(Job)
            .where(
                Job.kind == "SLA_NOTIFICATION",
                Job.status == "PENDING",
                Job.due_at <= now,
            )
            .order_by(Job.due_at)
            .limit(100)
            .with_for_update(skip_locked=True)
        ).all()
        for job in jobs:
            grievance = db.get(Grievance, UUID(job.payload["grievance_id"]))
            if not grievance:
                job.status = "FAILED"
                continue
            kind = job.payload["kind"]
            template = "ESCALATED" if kind == "ESCALATION" else "DELAY"
            event = Event(
                grievance_id=grievance.id,
                event_type=template,
                payload={"source_job": str(job.id), "kind": kind},
            )
            db.add(event)
            enqueue(db, event, grievance, template)
            owner = job.payload.get("owner_id")
            if owner and UUID(owner) != grievance.citizen_id:
                enqueue(db, event, grievance, template, UUID(owner))
            job.status = "COMPLETED"
        return len(jobs)


def claim(factory, now, channels=None, *, case_only=False, template=None):
    with factory() as db, db.begin():
        query = (
            select(Notification)
            .where(
                Notification.status.in_(("PENDING", "RETRY", "PROCESSING")),
                Notification.next_attempt_at <= now,
            )
            .order_by(Notification.next_attempt_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if template:
            query = query.where(Notification.payload["template"].astext == template)
        if case_only:
            query = query.where(
                Notification.payload["subscription_id"].astext.is_not(None)
            )
        if channels is not None:
            query = query.where(Notification.channel.in_(channels))
            if channels == ["whatsapp"] and settings.whatsapp_live_since:
                query = query.join(Event, Event.id == Notification.event_id).where(
                    Event.created_at >= settings.whatsapp_live_since
                )
        row = db.scalar(query)
        if not row:
            return None
        if row.payload.get("subscription_id"):
            verified = scoped_destination(db, row) is not None
        else:
            preference = db.get(ContactPreference, UUID(row.recipient_ref))
            verified = bool(
                preference
                and preference.verified_at
                and preference.channel == row.channel
            )
        if not verified:
            row.status = "CANCELLED"
            row.next_attempt_at = None
            return False
        count = db.scalar(
            select(func.count())
            .select_from(DeliveryAttempt)
            .where(DeliveryAttempt.notification_id == row.id)
        )
        if count >= MAX_ATTEMPTS:
            row.status = "FAILED"
            row.next_attempt_at = None
            return False
        attempt = DeliveryAttempt(
            notification_id=row.id,
            attempt=count + 1,
            simulated=False,
            outcome="UNKNOWN",
            created_at=now,
        )
        db.add(attempt)
        token = uuid4().hex
        row.payload = {**row.payload, "lease_token": token}
        row.status = "PROCESSING"
        row.next_attempt_at = now + LEASE
        db.flush()
        event = DeliveryEvent(
            event_id=str(row.id),
            type=row.payload["template"],
            grievance_id=row.payload["grievance_id"],
            recipient_ref=row.recipient_ref,
            channel=row.channel,
            language=row.language,
            template=row.payload["template"],
            idempotency_key=str(row.id),
            due_at=now,
        )
        return row.id, attempt.id, token, event


def finish(factory, notification_id, attempt_id, token, outcome: DeliveryOutcome, now):
    with factory() as db, db.begin():
        row = db.scalar(
            select(Notification)
            .where(Notification.id == notification_id)
            .with_for_update()
        )
        attempt = db.get(DeliveryAttempt, attempt_id)
        if (
            not row
            or row.status != "PROCESSING"
            or row.payload.get("lease_token") != token
        ):
            return
        attempt.simulated = outcome.mode == "SIMULATED"
        attempt.outcome = outcome.status
        attempt.provider_ref = outcome.provider_ref
        row.payload = {k: v for k, v in row.payload.items() if k != "lease_token"}
        if outcome.status in {"DELIVERED", "ACCEPTED"}:
            row.status = "SIMULATED" if attempt.simulated else outcome.status
            row.next_attempt_at = None
        elif outcome.retryable and attempt.attempt < MAX_ATTEMPTS:
            row.status = "RETRY"
            row.next_attempt_at = now + timedelta(minutes=2 ** (attempt.attempt - 1))
        else:
            row.status = "FAILED"
            row.next_attempt_at = None


@traced_step("notification-delivery", "tool")
def drain(
    factory,
    adapter: DeliveryPort,
    limit=100,
    now=None,
    channels=None,
    *,
    case_only=False,
    template=None,
):
    processed = 0
    for _ in range(limit):
        instant = now or now_utc()
        item = claim(factory, instant, channels, case_only=case_only, template=template)
        if item is None:
            break
        if item is False:
            continue
        notification_id, attempt_id, token, event = item
        try:
            outcome = asyncio.run(adapter.send(event))
            if outcome.event_id != event.event_id:
                raise ValueError("Mismatched delivery response")
        except Exception:
            outcome = DeliveryOutcome(
                event_id=event.event_id,
                status="UNKNOWN",
                mode="ACTUAL",
                provider_ref=None,
                retryable=True,
                error_code="ADAPTER_ERROR",
            )
        finish(factory, notification_id, attempt_id, token, outcome, instant)
        processed += 1
    return processed
