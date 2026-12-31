"""Process authenticated Meta events. Phone ownership never links a web account."""

from datetime import datetime, timezone
from hashlib import sha256
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models.audit_outbox import DeliveryAttempt, Job, Notification
from app.models.conversation import ConversationSession, Message
from app.models.grievance import Grievance
from app.models.identity import ChannelLink, ContactPreference, User
from app.schemas.intake import ChannelMessage, Confirmation
from app.services.identity import linked_citizen
from app.services.intake import conversation


def citizen(db: Session, sender: str):
    now = datetime.now(timezone.utc)
    link = db.scalar(
        select(ChannelLink).where(
            ChannelLink.provider == "whatsapp", ChannelLink.subject == sender
        )
    )
    if not link:
        subject = "whatsapp:" + sender
        db.execute(
            insert(User)
            .values(subject=subject)
            .on_conflict_do_nothing(index_elements=["subject"])
        )
        user = db.scalars(select(User).where(User.subject == subject)).one()
        db.execute(
            insert(ChannelLink)
            .values(
                provider="whatsapp", subject=sender, user_id=user.id, verified_at=now
            )
            .on_conflict_do_nothing(index_elements=["provider", "subject"])
        )
    return linked_citizen(db, "whatsapp", sender, ownership_verified=True)


def queue_reply(db, key, sender, text, received_at):
    db.execute(
        insert(Job)
        .values(
            job_key=f"wa-reply:{key}",
            kind="WHATSAPP_REPLY",
            due_at=datetime.now(timezone.utc),
            payload={
                "sender": sender,
                "text": text[:3500],
                "received_at": received_at.isoformat(),
            },
            status="PENDING",
        )
        .on_conflict_do_nothing(index_elements=["job_key"])
    )


def process(engine, sender: str, message_id: str, text: str, received_at: datetime):
    key = sha256(message_id.encode()).hexdigest()
    # A separate transaction serializes retries while intake uses its own transactions.
    from sqlalchemy import func

    with Session(engine) as guard, guard.begin():
        guard.execute(
            select(func.pg_advisory_xact_lock(func.hashtextextended("wa:" + key, 0)))
        )
        if guard.scalar(select(Job.id).where(Job.job_key == f"wa-reply:{key}")):
            return
        with Session(engine) as db:
            with db.begin():
                actor = citizen(db, sender)
                previous = db.scalar(
                    select(Message).where(
                        Message.provider == "whatsapp",
                        Message.sender_ref == str(actor.user_id),
                        Message.message_id == key,
                    )
                )
                current = db.scalar(
                    select(ConversationSession)
                    .where(
                        ConversationSession.citizen_id == actor.user_id,
                        ConversationSession.channel == "whatsapp",
                        ConversationSession.confirmed_at.is_(None),
                    )
                    .order_by(ConversationSession.updated_at.desc())
                    .limit(1)
                )
                previous_id = str(previous.session_id) if previous else None
                current_id = str(current.id) if current else None
                if text.strip().upper() == "CONFIRM":
                    prior = db.scalar(
                        select(Grievance).where(
                            Grievance.citizen_id == actor.user_id,
                            Grievance.client_submission_id
                            == uuid5(NAMESPACE_URL, "whatsapp:" + key),
                        )
                    )
                    if prior:
                        queue_reply(
                            db,
                            key,
                            sender,
                            f"Grievance registered. Reference: {prior.reference}",
                            received_at,
                        )
                        return
                if text.strip().upper() == "NOTIFY YES":
                    values = dict(
                        user_id=actor.user_id,
                        channel="whatsapp",
                        destination="+" + sender,
                        consented_at=received_at,
                        verified_at=received_at,
                    )
                    db.execute(
                        insert(ContactPreference)
                        .values(**values)
                        .on_conflict_do_update(index_elements=["user_id"], set_=values)
                    )
                    queue_reply(
                        db,
                        key,
                        sender,
                        "WhatsApp notifications enabled. Send STOP to opt out.",
                        received_at,
                    )
                    return
                if text.strip().upper() == "STOP":
                    pref = db.get(ContactPreference, actor.user_id)
                    if pref and pref.channel == "whatsapp":
                        db.delete(pref)
                    queue_reply(
                        db, key, sender, "WhatsApp notifications disabled.", received_at
                    )
                    return
            if text.strip().upper() == "CONFIRM" and current_id:
                with db.begin():
                    draft = conversation.resume(
                        db, actor, current_id, key, channel="whatsapp"
                    )
                if not draft.ready_to_confirm:
                    reply = "Please complete the missing details first."
                else:
                    receipt = conversation.confirm(
                        db,
                        actor,
                        current_id,
                        Confirmation(
                            revision=draft.revision,
                            schema_version=draft.schema_version,
                            client_submission_id=uuid5(
                                NAMESPACE_URL, "whatsapp:" + key
                            ),
                            confirmed=True,
                        ),
                        key,
                        channel="whatsapp",
                    )
                    reply = f"Grievance registered. Reference: {receipt.reference}"
            else:
                if previous_id:
                    with db.begin():
                        draft = conversation.resume(
                            db, actor, previous_id, key, channel="whatsapp"
                        )
                else:
                    draft = conversation.receive(
                        db,
                        actor,
                        ChannelMessage(
                            session_id=current_id,
                            message_id=key,
                            channel="whatsapp",
                            language="en",
                            text=text,
                            attachments=[],
                        ),
                        key,
                    )
                reply = draft.assistant_message
                if draft.ready_to_confirm:
                    facts = draft.draft
                    reply += (
                        f"\n{facts.description}\nLocation: {facts.locality}, {facts.taluka}"
                        f"\nCategory: {facts.category_id_suggestion}\nReply CONFIRM to register."
                    )
            with db.begin():
                queue_reply(db, key, sender, reply, received_at)


def status_update(engine, provider_id: str, status: str):
    if status not in {"sent", "delivered", "read", "failed"}:
        return
    with Session(engine) as db, db.begin():
        attempt = db.scalar(
            select(DeliveryAttempt)
            .where(DeliveryAttempt.provider_ref == provider_id)
            .with_for_update()
        )
        if not attempt:
            return
        row = db.get(Notification, attempt.notification_id)
        if not row or row.channel != "whatsapp":
            return
        if row.status == "DELIVERED" and status != "read":
            return
        if status in {"delivered", "read"}:
            row.status = "DELIVERED"
            attempt.outcome = "DELIVERED"
        elif status == "failed":
            row.status = "FAILED"
            attempt.outcome = "FAILED"
