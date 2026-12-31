"""Set explicit 384-dimension vector columns for E5-small embeddings."""

from alembic import op

revision = "0003_embedding_dimensions"
down_revision = "0002_identity"


def upgrade():
    op.execute("SET LOCAL search_path = public, extensions")
    for table in ("historical_embeddings", "grievance_embeddings"):
        op.execute(
            f"ALTER TABLE hackfusion.{table} "
            f"ALTER COLUMN embedding TYPE VECTOR(384)"
        )
    op.execute(
        "ALTER TABLE hackfusion.knowledge_chunks "
        "ALTER COLUMN embedding TYPE VECTOR(384)"
    )


def downgrade():
    op.execute("SET LOCAL search_path = public, extensions")
    for table in ("historical_embeddings", "grievance_embeddings", "knowledge_chunks"):
        op.execute(
            f"ALTER TABLE hackfusion.{table} "
            f"ALTER COLUMN embedding TYPE VECTOR"
        )
