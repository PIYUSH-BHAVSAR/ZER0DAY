"""Independent durable state for voice-optimized calls."""

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class VoiceCall(Base):
    __tablename__ = "ivr_v2_calls"
    interaction_key = sa.Column(sa.String(64), primary_key=True)
    caller_key = sa.Column(sa.String(64), nullable=False)
    citizen_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False)
    session_id = sa.Column(sa.Uuid, sa.ForeignKey("hackfusion.conversation_sessions.id"))
    state = sa.Column(JSONB, nullable=False)
    revision = sa.Column(sa.Integer, nullable=False)
    schema_version = sa.Column(sa.Integer, nullable=False)
    submission_id = sa.Column(sa.Uuid, nullable=False)
    reviewed_revision = sa.Column(sa.Integer)
    reviewed_schema_version = sa.Column(sa.Integer)
    reference = sa.Column(sa.Text)
    outcome = sa.Column(sa.Text)


class VoiceTurn(Base):
    __tablename__ = "ivr_v2_turns"
    __table_args__ = (sa.UniqueConstraint("interaction_key", "message_id"),)
    id = sa.Column(sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()"))
    interaction_key = sa.Column(sa.String(64), sa.ForeignKey("hackfusion.ivr_v2_calls.interaction_key"), nullable=False)
    message_id = sa.Column(sa.String(128), nullable=False)
    request_hash = sa.Column(sa.String(64), nullable=False)
    response = sa.Column(JSONB, nullable=False)
