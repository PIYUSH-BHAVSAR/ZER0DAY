"""Guest contacts, scoped grants and private tracking credentials."""

import sqlalchemy as sa
from alembic import op

revision = "0002_identity"
down_revision = "0001_foundation"


def upgrade():
    op.add_column(
        "users",
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.true()),
        schema="hackfusion",
    )
    op.create_check_constraint(
        "valid_grant_scope",
        "role_grants",
        "(role IN ('officer','supervisor','senior_officer','reviewer') AND department_id IS NOT NULL) OR (role IN ('admin','super_admin') AND department_id IS NULL)",
        schema="hackfusion",
    )
    op.create_table(
        "contact_preferences",
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("hackfusion.users.id"), primary_key=True
        ),
        sa.Column("channel", sa.Text(), nullable=False),
        sa.Column("destination", sa.Text(), nullable=False),
        sa.Column(
            "consented_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column("verified_at", sa.DateTime(timezone=True)),
        sa.CheckConstraint(
            "channel IN ('email','sms','whatsapp','voice')",
            name="valid_contact_channel",
        ),
        schema="hackfusion",
    )
    op.create_table(
        "tracking_access",
        sa.Column(
            "grievance_id",
            sa.Uuid(),
            sa.ForeignKey("hackfusion.grievances.id"),
            primary_key=True,
        ),
        sa.Column("token_digest", sa.LargeBinary(), nullable=False, unique=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        schema="hackfusion",
    )


def downgrade():
    op.drop_table("tracking_access", schema="hackfusion")
    op.drop_table("contact_preferences", schema="hackfusion")
    op.drop_constraint("valid_grant_scope", "role_grants", schema="hackfusion")
    op.drop_column("users", "active", schema="hackfusion")
