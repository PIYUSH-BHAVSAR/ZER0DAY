from alembic import context

import app.models  # noqa: F401
from app.core.database import Base, make_engine


def include_name(name, type_, parent_names):
    return type_ != "schema" or name == "hackfusion"


def migrate(**kwargs):
    context.configure(
        target_metadata=Base.metadata,
        include_schemas=True,
        include_name=include_name,
        version_table_schema="hackfusion",
        **kwargs,
    )
    with context.begin_transaction():
        context.execute("CREATE SCHEMA IF NOT EXISTS hackfusion")
        context.execute("REVOKE ALL ON SCHEMA hackfusion FROM PUBLIC")
        # Reflect vector whether installed in public or Supabase's extensions schema.
        context.execute("SET LOCAL search_path = public, extensions")
        context.run_migrations()


if context.is_offline_mode():
    migrate(url="postgresql+psycopg://", literal_binds=True)
else:
    with make_engine().connect() as connection:
        migrate(connection=connection)
