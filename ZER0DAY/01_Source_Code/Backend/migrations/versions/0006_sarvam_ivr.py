"""Add isolated Sarvam IVR call and turn state."""

from alembic import op

revision = "0006_sarvam_ivr"
down_revision = "0005_global_reviewers"


def upgrade():
    op.execute("""
        CREATE TABLE hackfusion.ivr_calls (
            interaction_key VARCHAR(64) PRIMARY KEY,
            caller_key VARCHAR(64) NOT NULL,
            citizen_id UUID NOT NULL REFERENCES hackfusion.users(id),
            session_id UUID REFERENCES hackfusion.conversation_sessions(id),
            review_revision INTEGER,
            review_schema_version INTEGER,
            submission_id UUID NOT NULL,
            reference TEXT,
            outcome TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE hackfusion.ivr_turns (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            interaction_key VARCHAR(64) NOT NULL REFERENCES hackfusion.ivr_calls(interaction_key),
            message_id VARCHAR(128) NOT NULL,
            request_hash VARCHAR(64) NOT NULL,
            response JSONB NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (interaction_key, message_id)
        )
    """)
    op.execute("REVOKE ALL ON hackfusion.ivr_calls, hackfusion.ivr_turns FROM PUBLIC")


def downgrade():
    op.drop_table("ivr_turns", schema="hackfusion")
    op.drop_table("ivr_calls", schema="hackfusion")
