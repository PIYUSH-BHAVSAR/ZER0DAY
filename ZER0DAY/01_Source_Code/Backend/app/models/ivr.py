"""Private state for Sarvam calls, separate from canonical intake tables."""

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class IVRCall(Base):
    __tablename__ = "ivr_calls"

    interaction_key = sa.Column(sa.String(64), primary_key=True)
    caller_key = sa.Column(sa.String(64), nullable=False)
    citizen_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False)
    session_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.conversation_sessions.id"))
    review_revision = sa.Column(sa.Integer)
    review_schema_version = sa.Column(sa.Integer)
    submission_id = sa.Column(sa.Uuid, nullable=False)
    reference = sa.Column(sa.Text)
    outcome = sa.Column(sa.Text)
    created_at = sa.Column(sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now())


class IVRTurn(Base):
    __tablename__ = "ivr_turns"
    __table_args__ = (sa.UniqueConstraint("interaction_key", "message_id"),)

    id = sa.Column(sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()"))
    interaction_key = sa.Column(sa.String(64), sa.ForeignKey("hackfusion.ivr_calls.interaction_key"), nullable=False)
    message_id = sa.Column(sa.String(128), nullable=False)
    request_hash = sa.Column(sa.String(64), nullable=False)
    response = sa.Column(JSONB, nullable=False)
    created_at = sa.Column(sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now())
