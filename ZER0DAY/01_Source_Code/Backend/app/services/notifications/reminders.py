"""Bounded reminders and silent-draft attention. Silence never confirms a case."""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from app.models.audit_outbox import Event, Job
from app.models.conversation import ConversationSession
from app.models.grievance import Grievance
from app.services.notifications.outbox import publish


def reserve(db, key, kind, now, payload):
    result = db.execute(
        insert(Job)
        .values(
            job_key=key,
            kind=kind,
            due_at=now,
            payload=payload,
            status="HUMAN_REVIEW" if kind == "HUMAN_ATTENTION" else "COMPLETED",
        )
        .on_conflict_do_nothing(index_elements=["job_key"])
        .returning(Job.id)
    )
    return result.scalar_one_or_none() is not None


def check(db, now):
    count = 0
    rows = db.scalars(
        select(Grievance)
        .where(Grievance.status == "AWAITING_CONFIRMATION")
        .with_for_update(skip_locked=True)
    ).all()
    for grievance in rows:
        reported = db.scalar(
            select(Event.created_at)
            .where(
                Event.grievance_id == grievance.id,
                Event.event_type == "RESOLUTION_REPORTED",
            )
            .order_by(Event.created_at.desc())
            .limit(1)
        )
        if not reported or now < reported + timedelta(hours=24):
            continue
        hours = (now - reported).total_seconds() / 3600
        slot = 1 if hours < 48 else 2
        key = f"feedback-reminder:{grievance.id}:{reported.isoformat()}:{slot}"
        if reserve(db, key, "REMINDER_SENT", now, {"grievance_id": str(grievance.id)}):
            publish(db, grievance, "REMINDER", {"slot": slot})
            count += 1
        if hours >= 72:
            reserve(
                db,
                f"silent-feedback:{grievance.id}:{reported.isoformat()}",
                "HUMAN_ATTENTION",
                now,
                {"grievance_id": str(grievance.id)},
            )
    drafts = db.scalars(
        select(ConversationSession)
        .where(
            ConversationSession.confirmed_at.is_(None),
            ConversationSession.updated_at <= now - timedelta(hours=24),
        )
        .with_for_update(skip_locked=True)
    ).all()
    for draft in drafts:
        reserve(
            db,
            f"silent-draft:{draft.id}:{draft.revision}",
            "HUMAN_ATTENTION",
            now,
            {"session_id": str(draft.id), "reason": "INCOMPLETE_DRAFT"},
        )
    return count
