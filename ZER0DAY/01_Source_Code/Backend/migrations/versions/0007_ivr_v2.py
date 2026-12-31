"""Independent IVR v2 call and turn persistence."""

from alembic import op

revision = "0007_ivr_v2"
down_revision = "0006_sarvam_ivr"


def upgrade():
    op.execute("""CREATE TABLE hackfusion.ivr_v2_calls (
        interaction_key VARCHAR(64) PRIMARY KEY,
        caller_key VARCHAR(64) NOT NULL,
        citizen_id UUID NOT NULL REFERENCES hackfusion.users(id),
        session_id UUID REFERENCES hackfusion.conversation_sessions(id),
        state JSONB NOT NULL,
        revision INTEGER NOT NULL,
        schema_version INTEGER NOT NULL,
        submission_id UUID NOT NULL,
        reviewed_revision INTEGER,
        reviewed_schema_version INTEGER,
        reference TEXT,
        outcome TEXT
    )""")
    op.execute("""CREATE TABLE hackfusion.ivr_v2_turns (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        interaction_key VARCHAR(64) NOT NULL REFERENCES hackfusion.ivr_v2_calls(interaction_key),
        message_id VARCHAR(128) NOT NULL,
        request_hash VARCHAR(64) NOT NULL,
        response JSONB NOT NULL,
        UNIQUE (interaction_key, message_id)
    )""")
    op.execute("REVOKE ALL ON hackfusion.ivr_v2_calls, hackfusion.ivr_v2_turns FROM PUBLIC")


def downgrade():
    op.drop_table("ivr_v2_turns", schema="hackfusion")
    op.drop_table("ivr_v2_calls", schema="hackfusion")
