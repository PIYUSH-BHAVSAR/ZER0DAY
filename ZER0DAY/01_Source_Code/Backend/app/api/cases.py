"""Citizen-owned status and revision-bound resolution decisions."""

import re
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel, Field, PositiveInt, StrictBool
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import authenticated, current_user, session
from app.api.intake import IntakeRoute
from app.core.auth import Identity
from app.core.config import settings
from app.models.audit_outbox import AuditLog, Event
from app.models.feedback import Feedback
from app.models.grievance import Grievance, Review
from app.models.identity import CaseWhatsApp
from app.models.incident import Incident
from app.models.policy import CategoryPolicy, PolicyVersion
from app.models.work_order import WorkOrder
from app.schemas.auth import ContactInput, ContactStatus, Principal
from app.services.escalation.disputes import reopen_dispute
from app.services.evidence.verification import authorize_incident
from app.services.identity import save_contact
from app.services.intake.conversation import IntakeError
from app.services.notifications import subscriptions
from app.services.notifications.outbox import TEMPLATES, UPDATES, publish
from app.services.policy.registration import authorized_answer

router = APIRouter(prefix="/citizen/cases", route_class=IntakeRoute, tags=["citizen"])


def mock_resolution_webhook(db, grievance):
    """Local receipt for the mock municipal system, within the feedback transaction."""
    db.add(
        Event(
            grievance_id=grievance.id,
            event_type="RESOLUTION_WEBHOOK",
            payload={
                "outcome": "SIMULATED",
                "reference": f"mock:resolution:{grievance.id}:{grievance.revision}",
                "status": grievance.status,
            },
        )
    )


class Citation(BaseModel):
    quote: str
    title: str
    source: str
    page: int
    version: str


class CaseUpdate(BaseModel):
    message: str
    created_at: datetime


class Status(BaseModel):
    updates: list[CaseUpdate] = Field(default_factory=list)
    information_answer: list[Citation] = Field(default_factory=list)
    reference: str
    status: str
    revision: int
    submitted_at: datetime


class Decision(BaseModel):
    revision: PositiveInt
    resolved: StrictBool


def owned(db, actor, reference, lock=False):
    stmt = select(Grievance).where(
        Grievance.reference == reference, Grievance.citizen_id == actor.user_id
    )
    case = db.scalar(stmt.with_for_update() if lock else stmt)
    if not case:
        raise IntakeError(404, "NOT_FOUND", "Case unavailable.")
    return case


@router.post("/review-email")
def review_email(
    identity: Identity = Depends(authenticated),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> ContactStatus:
    if (
        identity.guest
        or not identity.email
        or not identity.subject.startswith("supabase:")
    ):
        raise IntakeError(
            403, "EMAIL_UNVERIFIED", "Confirm your email before signing in."
        )
    contact = ContactInput(channel="email", destination=identity.email, consent=True)
    with db.begin():
        return save_contact(db, actor.user_id, identity, contact)


@router.get("")
def my_cases(
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=50),
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> list[Status]:
    return [
        Status.model_validate(row, from_attributes=True)
        for row in db.scalars(
            select(Grievance)
            .where(Grievance.citizen_id == actor.user_id)
            .order_by(Grievance.submitted_at.desc(), Grievance.id.desc())
            .offset(offset)
            .limit(limit)
        )
    ]


@router.get("/{reference}")
def status(
    reference: str,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> Status:
    g = owned(db, actor, reference)
    result = Status.model_validate(g, from_attributes=True)
    answer = (g.priority_inputs or {}).get("decision", {}).get("information_answer", [])
    if answer and g.status in ("AWAITING_CONFIRMATION", "CLOSED"):
        result.information_answer = [Citation.model_validate(item) for item in answer]
    labels = {**TEMPLATES, **UPDATES}
    events = db.scalars(
        select(Event)
        .where(Event.grievance_id == g.id, Event.event_type.in_(labels))
        .order_by(Event.created_at.desc())
        .limit(50)
    )
    for ev in events:
        kind = ev.event_type
        if kind == "EVIDENCE_REVIEWED" and not ev.payload.get("approved"):
            kind = "REWORK"
        result.updates.append(
            CaseUpdate(message=labels[kind][0], created_at=ev.created_at)
        )
    return result


@router.post("/{reference}/feedback")
def feedback(
    reference: str,
    body: Decision,
    request: Request,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> Status:
    with db.begin():
        g = owned(db, actor, reference, True)
        key = f"resolution:{g.id}:{body.revision}"
        decision = "CONFIRMED" if body.resolved else "DISPUTED"
        prior = db.scalar(select(Feedback).where(Feedback.event_key == key))
        if prior and prior.decision == decision:
            return Status.model_validate(g, from_attributes=True)
        if prior or g.revision != body.revision or g.status != "AWAITING_CONFIRMATION":
            raise IntakeError(409, "STALE_CASE", "Refresh the case before responding.")
        now = datetime.now(timezone.utc)
        cid = request.state.correlation_id
        entry = Feedback(
            id=uuid4(), grievance_id=g.id, decision=decision, event_key=key
        )
        db.add(entry)
        db.flush()
        details = (g.priority_inputs or {}).get("decision", {})
        answer = details.get("information_answer")
        if answer and not g.incident_id and details.get("kind") == "information":
            active = db.scalar(
                select(PolicyVersion)
                .where(PolicyVersion.active.is_(True))
                .with_for_update()
            )
            cat = db.get(CategoryPolicy, (g.version_id, g.category_id))
            allowed = bool(
                body.resolved
                and active
                and active.id == g.version_id
                and cat
                and cat.auto_resolution_allowed
                and not cat.sensitive
                and not cat.identity_hiding
                and details["confidence"]
                >= active.configuration.get("decision", {}).get("min_confidence", 0.8)
                and authorized_answer(db, g.category_id, answer)
            )
            g.revision += 1
            g.status = "CLOSED" if allowed else "HUMAN_REVIEW"
            if allowed:
                mock_resolution_webhook(db, g)
            if not allowed:
                db.add(
                    Review(
                        grievance_id=g.id,
                        reason="INFORMATION_DISPUTED"
                        if not body.resolved
                        else "INFORMATION_REVALIDATION_FAILED",
                        status="PENDING",
                    )
                )
            db.add(
                AuditLog(
                    grievance_id=g.id,
                    actor="AI_SYSTEM",
                    correlation_id=cid,
                    action="INFORMATION_RESOLUTION",
                    confidence=details["confidence"],
                    retrieved_ids={"municipal": [x["document_id"] for x in answer]},
                    summary=f"Citizen {decision}, policy {g.version_id}",
                    result=g.status,
                )
            )
            publish(db, g, "CLOSED" if allowed else "HUMAN_REVIEW")
        elif body.resolved:
            incident = (
                db.get(Incident, g.incident_id, with_for_update=True)
                if g.incident_id
                else None
            )
            if not incident:
                raise IntakeError(409, "REVIEW_REQUIRED", "Officer review required.")
            cases = authorize_incident(db, incident.id)
            orders = list(
                db.scalars(
                    select(WorkOrder)
                    .where(WorkOrder.incident_id == incident.id)
                    .with_for_update()
                )
            )
            if not orders or any(o.status != "COMPLETED" for o in orders):
                raise IntakeError(409, "WORK_PENDING", "Work remains incomplete.")
            g.status = "CLOSED"
            g.revision += 1
            if all(case.status == "CLOSED" for case in cases):
                incident.closed_at = now
            publish(db, g, "CLOSED")
        else:
            reopen_dispute(db, g.id, entry.id, now, cid)
            g.revision = max(g.revision, body.revision + 1)
            publish(db, g, "REOPENED")
            if g.status == "HUMAN_REVIEW":
                publish(db, g, "HUMAN_REVIEW")
        db.add(
            AuditLog(
                grievance_id=g.id,
                actor=str(actor.user_id),
                correlation_id=cid,
                action="RESOLUTION_FEEDBACK",
                result=decision,
                retrieved_ids={},
                summary="Citizen resolution decision",
            )
        )
        return Status.model_validate(g, from_attributes=True)


class WhatsAppRequest(BaseModel):
    phone: str
    consent: StrictBool


class SubscriptionStatus(BaseModel):
    state: str
    verification_url: str | None = None


@router.get("/{reference}/whatsapp")
def subscription_status(
    reference: str,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> SubscriptionStatus:
    case = owned(db, actor, reference)
    sub = db.get(CaseWhatsApp, case.id)
    state = "off"
    if sub and sub.verified_at:
        state = "verified"
    elif sub and sub.expires_at > datetime.now(timezone.utc):
        state = "pending"
    return SubscriptionStatus(state=state)


@router.post("/{reference}/whatsapp")
def subscribe(
    reference: str,
    body: WhatsAppRequest,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> SubscriptionStatus:
    number = settings.whatsapp_display_number
    if not re.fullmatch(r"[1-9][0-9]{7,14}", number):
        raise IntakeError(503, "UNAVAILABLE", "WhatsApp is not configured.")
    if not body.consent or not re.fullmatch(r"[6-9][0-9]{9}", body.phone):
        raise IntakeError(
            422, "INVALID_CONTACT", "Enter a mobile number and confirm consent."
        )
    with db.begin():
        case = owned(db, actor, reference, True)
        try:
            code = subscriptions.begin(db, case, "91" + body.phone)
        except ValueError as exc:
            raise IntakeError(409, "ALREADY_ACTIVE", str(exc)) from exc
    return SubscriptionStatus(
        state="pending",
        verification_url=f"https://wa.me/{number}?text=NCC%20VERIFY%20{code}",
    )


@router.delete("/{reference}/whatsapp")
def unsubscribe(
    reference: str,
    actor: Principal = Depends(current_user),
    db: Session = Depends(session),
) -> SubscriptionStatus:
    with db.begin():
        case = owned(db, actor, reference, True)
        subscriptions.cancel(db, db.get(CaseWhatsApp, case.id, with_for_update=True))
    return SubscriptionStatus(state="off")
