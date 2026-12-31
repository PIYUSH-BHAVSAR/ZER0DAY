import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class ConversationSession(Base):
    __tablename__ = "conversation_sessions"
    __table_args__ = (
        sa.UniqueConstraint("id", "citizen_id"),
        sa.CheckConstraint("revision >= 0"),
    )
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    citizen_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.users.id"), nullable=False
    )
    language = sa.Column(sa.Text, nullable=False)
    channel = sa.Column(sa.Text, nullable=False)
    draft = sa.Column(JSONB, nullable=False)
    schema_version = sa.Column(sa.Integer, nullable=False)
    revision = sa.Column(sa.Integer, nullable=False)
    confirmed_at = sa.Column(sa.DateTime(timezone=True))
    updated_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )


class Message(Base):
    __tablename__ = "messages"
    __table_args__ = (sa.UniqueConstraint("provider", "sender_ref", "message_id"),)
    id = sa.Column(
        sa.Uuid, primary_key=True, server_default=sa.text("gen_random_uuid()")
    )
    session_id = sa.Column(
        sa.Uuid, sa.ForeignKey("hackfusion.conversation_sessions.id"), nullable=False
    )
    provider = sa.Column(sa.Text, nullable=False)
    sender_ref = sa.Column(sa.Text, nullable=False)
    message_id = sa.Column(sa.Text, nullable=False)
    content = sa.Column(sa.Text, nullable=False)
    created_at = sa.Column(
        sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )
