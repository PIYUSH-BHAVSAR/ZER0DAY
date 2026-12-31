"""Internal identity boundary. Only trusted adapters may resolve verified channel links."""

import secrets
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.auth import Identity, InvalidSession
from app.models.grievance import Grievance
from app.models.identity import (
    ChannelLink,
    ContactPreference,
    RoleGrant,
    TrackingAccess,
    User,
)
from app.schemas.auth import ContactInput, ContactStatus, Grant, Principal


class AccessDenied(Exception):
    pass


def principal(db: Session, identity: Identity) -> Principal:
    user = db.scalar(select(User).where(User.subject == identity.subject))
    if user is None:
        db.execute(
            insert(User)
            .values(subject=identity.subject)
            .on_conflict_do_nothing(index_elements=["subject"])
        )
        user = db.scalars(select(User).where(User.subject == identity.subject)).one()
    if not user.active:
        raise AccessDenied
    grants = ()
    if (
        not identity.guest
        and identity.email
        and identity.subject.startswith("supabase:")
    ):
        grants = tuple(
            Grant(role=r.role, department_id=r.department_id)
            for r in db.scalars(
                select(RoleGrant)
                .where(RoleGrant.user_id == user.id)
                .order_by(RoleGrant.role, RoleGrant.department_id)
            )
        )
    return Principal(user_id=user.id, guest=identity.guest, grants=grants)


def linked_citizen(
    db: Session, provider: str, subject: str, *, ownership_verified: bool
) -> Principal:
    """Caller ID is insufficient. Adapters verify ownership before resuming."""
    if not ownership_verified or provider not in {"ivr", "whatsapp"}:
        raise InvalidSession
    user = db.scalar(
        select(User)
        .join(ChannelLink)
        .where(
            ChannelLink.provider == provider,
            ChannelLink.subject == subject,
            User.active.is_(True),
        )
    )
    if not user:
        raise InvalidSession
    return Principal(user_id=user.id, guest=False)


def save_contact(
    db: Session, user_id: UUID, identity: Identity, contact: ContactInput
) -> ContactStatus:
    expected = {
        "email": identity.email,
        "sms": identity.phone,
        "voice": identity.phone,
    }.get(contact.channel)
    verified = expected == contact.destination and not identity.guest
    values = dict(
        channel=contact.channel,
        destination=contact.destination,
        consented_at=func.now(),
        verified_at=func.now() if verified else None,
    )
    db.execute(
        insert(ContactPreference)
        .values(user_id=user_id, **values)
        .on_conflict_do_update(index_elements=["user_id"], set_=values)
    )
    return ContactStatus(channel=contact.channel, verified=verified)


def issue_tracking(db: Session, owner: Principal, grievance_id: UUID) -> str:
    """Return once at registration. Rotation invalidates the previous secret."""
    case = db.get(Grievance, grievance_id)
    if not case or case.citizen_id != owner.user_id:
        raise AccessDenied
    token = secrets.token_urlsafe(32)
    values = dict(
        token_digest=sha256(token.encode()).digest(),
        expires_at=datetime.now(timezone.utc) + timedelta(days=90),
    )
    db.execute(
        insert(TrackingAccess)
        .values(grievance_id=grievance_id, **values)
        .on_conflict_do_update(index_elements=["grievance_id"], set_=values)
    )
    return token


def tracking_case(db: Session, token: str) -> UUID:
    case_id = db.scalar(
        select(TrackingAccess.grievance_id).where(
            TrackingAccess.token_digest == sha256(token.encode()).digest(),
            TrackingAccess.expires_at > func.now(),
        )
    )
    if case_id is None:
        raise InvalidSession
    return case_id


def revoke_tracking(db: Session, grievance_id: UUID):
    db.execute(
        delete(TrackingAccess).where(TrackingAccess.grievance_id == grievance_id)
    )
