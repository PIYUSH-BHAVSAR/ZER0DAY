"""Private WhatsApp consent scoped to one registered grievance."""

from alembic import op

revision = "0004_case_whatsapp"
down_revision = "0003_embedding_dimensions"


def upgrade():
    op.execute("""
        CREATE TABLE hackfusion.case_whatsapp (
            grievance_id UUID PRIMARY KEY REFERENCES hackfusion.grievances(id),
            subscription_id UUID NOT NULL UNIQUE,
            challenge BYTEA UNIQUE,
            expires_at TIMESTAMPTZ,
            consented_at TIMESTAMPTZ NOT NULL,
            verified_at TIMESTAMPTZ,
            destination TEXT
        )
    """)
    op.execute("REVOKE ALL ON hackfusion.case_whatsapp FROM PUBLIC")


def downgrade():
    op.drop_table("case_whatsapp", schema="hackfusion")
