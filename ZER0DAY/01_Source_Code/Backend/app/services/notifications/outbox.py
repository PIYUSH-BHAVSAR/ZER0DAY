"""Transactional notification creation. Destinations are resolved only at delivery."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models.audit_outbox import Event, Notification
from app.models.conversation import ConversationSession
from app.models.grievance import Grievance, Review
from app.models.identity import CaseWhatsApp, ContactPreference, User

TEMPLATES = {
    "HUMAN_REVIEW": (
        "Grievance sent for human review",
        "तक्रार अधिकाऱ्यांच्या पुनरावलोकनासाठी पाठवली",
        "शिकायत अधिकारी की समीक्षा के लिए भेजी गई",
    ),
    "REGISTERED": ("Grievance registered", "तक्रार नोंदवली", "शिकायत दर्ज हुई"),
    "ASSIGNED": ("Work assigned", "काम सोपवले", "काम सौंपा गया"),
    "PROGRESS": ("Work progress updated", "कामाची प्रगती बदलली", "काम की प्रगति बदली"),
    "DELAY": ("Delay risk detected", "विलंबाची शक्यता आहे", "देरी की संभावना है"),
    "RESOLUTION_REPORTED": (
        "Resolution awaits confirmation",
        "निराकरणाची पुष्टी करा",
        "समाधान की पुष्टि करें",
    ),
    "REOPENED": ("Grievance reopened", "तक्रार पुन्हा उघडली", "शिकायत फिर खोली गई"),
    "ESCALATED": (
        "Grievance escalated",
        "तक्रार वरिष्ठांकडे पाठवली",
        "शिकायत वरिष्ठ अधिकारी को भेजी गई",
    ),
    "CLOSED": ("Grievance closed", "तक्रार बंद केली", "शिकायत बंद हुई"),
    "REMINDER": ("Please review your grievance", "कृपया तक्रार तपासा", "कृपया शिकायत देखें"),
}


def enqueue(db: Session, event: Event, grievance: Grievance, kind: str, recipient=None):
    if kind not in TEMPLATES:
        raise ValueError("Unknown notification template")
    recipient = recipient or grievance.citizen_id
    if not db.scalar(
        select(User.id).where(User.id == recipient, User.active.is_(True))
    ):
        return False
    sub = (
        db.get(CaseWhatsApp, grievance.id)
        if recipient == grievance.citizen_id
        else None
    )
    payload = {"template": kind, "grievance_id": str(grievance.id)}
    if kind == "HUMAN_REVIEW":
        preference = db.get(ContactPreference, recipient)
        if (
            not preference
            or preference.channel != "email"
            or not preference.verified_at
        ):
            return False
        channel = "email"
    elif sub and sub.verified_at:
        channel = "whatsapp"
        payload["subscription_id"] = str(sub.subscription_id)
        payload["event_type"] = event.event_type
        if event.event_type == "EVIDENCE_REVIEWED" and not event.payload.get(
            "approved"
        ):
            payload["event_type"] = "REWORK"
    else:
        preference = db.get(ContactPreference, recipient)
        if not preference or not preference.verified_at:
            return False
        channel = preference.channel
    language = (
        db.scalar(
            select(ConversationSession.language).where(
                ConversationSession.id == grievance.session_id
            )
        )
        if recipient == grievance.citizen_id
        else "en"
    )
    language = language if language in {"en", "mr", "hi"} else "en"
    db.flush()
    db.execute(
        insert(Notification)
        .values(
            event_id=event.id,
            recipient_ref=str(recipient),
            channel=channel,
            language=language,
            payload=payload,
            status="PENDING",
            next_attempt_at=datetime.now(timezone.utc),
        )
        .on_conflict_do_nothing(index_elements=["event_id", "recipient_ref", "channel"])
    )
    return True


def publish(db, grievance, kind, payload=None, recipient=None):
    if kind == "HUMAN_REVIEW" and not db.scalar(
        select(Review.id)
        .where(Review.grievance_id == grievance.id, Review.status == "PENDING")
        .limit(1)
    ):
        db.add(
            Review(grievance_id=grievance.id, reason="HUMAN_REVIEW", status="PENDING")
        )
    event = Event(grievance_id=grievance.id, event_type=kind, payload=payload or {})
    db.add(event)
    enqueue(db, event, grievance, kind, recipient)
    return event


def render(kind, language):
    return TEMPLATES[kind][{"en": 0, "mr": 1, "hi": 2}.get(language, 0)]


def scoped_destination(db, row):
    if row.channel != "whatsapp" or not row.payload.get("subscription_id"):
        return None
    from uuid import UUID

    sub = db.get(CaseWhatsApp, UUID(row.payload["grievance_id"]))
    if (
        sub
        and sub.verified_at
        and str(sub.subscription_id) == row.payload["subscription_id"]
    ):
        return sub
    return None


UPDATES = {
    "EVIDENCE_SUBMITTED": (
        "Repair evidence is awaiting review",
        "दुरुस्तीचा पुरावा तपासणीसाठी पाठवला आहे",
        "मरम्मत का प्रमाण समीक्षा के लिए भेजा गया है",
    ),
    "EVIDENCE_REVIEWED": (
        "Work evidence approved",
        "कामाचा पुरावा मंजूर झाला",
        "काम का प्रमाण स्वीकृत हुआ",
    ),
    "REWORK": (
        "Further work requested",
        "पुढील कामाची विनंती केली आहे",
        "आगे काम करने का अनुरोध किया गया",
    ),
    "WORK_ORDER_READY": ("Next task ready", "पुढील काम तयार आहे", "अगला काम तैयार है"),
    "WORK_ORDER_TRANSFERRED": (
        "Task transferred",
        "काम हस्तांतरित झाले",
        "काम हस्तांतरित हुआ",
    ),
    "TRANSFER_LOOP_STOPPED": (
        "Transfer requires review",
        "हस्तांतरणासाठी पुनरावलोकन आवश्यक",
        "हस्तांतरण की समीक्षा आवश्यक है",
    ),
}


def case_status(row):
    labels = UPDATES.get(
        row.payload.get("event_type"), TEMPLATES[row.payload["template"]]
    )
    return labels[{"en": 0, "mr": 1, "hi": 2}[row.language]]
