# Backend
Piyush owns the composition root. Export each APIRouter from its module and include it once in app/api/router.py. Arjan registers channel handlers in api/channels/router.py. Never import main from a feature. Keep schemas independent and inject service dependencies. See ../docs/architecture.md and the root setup guide.

## Supabase setup for Milestone 2

Use a fresh PostgreSQL 15+ project. Open the SQL Editor as project owner and run the entire [schema.sql](scripts/schema.sql) once. It creates the private hackfusion schema, enables vector, creates tables and records the Alembic revision in one transaction. Leave hackfusion out of exposed API schemas. Use backend SQLAlchemy connections only. No Supabase Auth tables are changed.

In the repository root, copy .env.example to .env if missing. In Supabase open Connect and copy the [direct or session pooler connection URI](https://supabase.com/docs/guides/database/connecting-to-postgres) on port 5432. Use the session pooler for IPv4-only networks. Paste it into DATABASE_URL, replacing the password placeholder with the percent-encoded database password. Require SSL. Use verify-full and a trusted CA for certificate verification in deployment. Keep database and privileged API credentials out of Vite. Auth requires SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. SUPABASE_SECRET_KEY is unused. These keys cannot authenticate PostgreSQL.

Run from the repository root in PowerShell. Use a synthetic development project for seed data. Skip the seed command for an empty deployment.

```powershell
Set-Location backend
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
.venv/Scripts/python -m scripts.check_db
.venv/Scripts/python -m scripts.seed
.venv/Scripts/python -m uvicorn app.main:app --reload
```

The connection check verifies the migration head and vector extension. API health still means liveness only. The importer reads ../data/seed from the checkout, validates the synthetic V1 pack, locks imports and writes atomically. Same checksum skips. Changed input with existing policies requires review. No live tickets are generated.

## Local alternative and schema maintenance

Leave DATABASE_URL blank for local development. Set POSTGRES_PASSWORD in root .env even if the file already exists. Start the local db using the root Compose instructions. In backend run `.venv/Scripts/alembic upgrade head` instead of pasting SQL, then use check_db and seed. Compose always starts its local database and requires a local password. Use native backend startup for Supabase without Docker. The container reads DATABASE_URL from Compose if configured. Seed from the host checkout.

Use Alembic for upgrades after either initial setup. Never replay the fresh-install file over an existing database. Use a migration owner for schema changes and provision a separate least-privilege backend login with schema usage and only required table privileges before production. No browser database grants are needed.

After a reviewed migration, run these from backend and include the refreshed SQL in the same change.

```powershell
.venv/Scripts/python -m scripts.schema
.venv/Scripts/python -m pytest -q
.venv/Scripts/alembic check
```

The schema generator runs offline. The last command requires a migrated database. The integration test only runs when HF_TEST_DATABASE_URL is explicitly set in the shell to a disposable, empty migrated database. It writes synthetic records and checks transaction rollback and repeat imports. Never point it at a shared environment.

## Milestone 3 | Identity review

Existing 0001 installations use `.venv/Scripts/alembic upgrade head` from backend after review and backup. Verify the target environment first and run `.venv/Scripts/python -m scripts.check_db` afterward. The full schema.sql is for empty projects only. Revision 0002 adds contact preferences, private tracking access, user deactivation and role scope constraints. Review incompatible pre-existing role grants before upgrading. Downgrade removes the new data.

Set SUPABASE_URL to the HTTPS project origin and SUPABASE_PUBLISHABLE_KEY to its publishable key in the root .env. Use the same project for Auth and PostgreSQL. Keep email confirmation enabled. Enable [anonymous sign-in](https://supabase.com/docs/guides/auth/auth-anonymous) with abuse protection for guest web access. Before enabling this on a shared project, review existing authenticated-role policies. Anonymous Supabase users also receive the authenticated database role.

The client obtains a Supabase session using anonymous sign-in or normal sign-in. Send the access token as a Bearer token over HTTPS. FastAPI checks /auth/v1/user with Supabase on each request. Provider outages fail closed. Access and refresh tokens must never appear in logs or URLs. Link a permanent identity to the same guest account to retain ownership. Signing out of an unlinked guest session can lose access. No lookup by phone or complaint reference.

Invite staff via the Supabase dashboard. After accepting, have them call GET /api/auth/me once. An authorized DB operator with access to auth.users can then grant or revoke roles with the Supabase user UUID (distinct from the internal user_id). Review the target and department before running these examples.

```powershell
.venv/Scripts/python -m scripts.staff grant <supabase-uuid> officer --department D001
.venv/Scripts/python -m scripts.staff revoke <supabase-uuid> officer --department D001
```

Replace the angle-bracket placeholder first. Department roles are officer, supervisor, senior_officer and reviewer. Admin and super_admin omit --department. Grants are independent. Only explicit reviewer grants enable restricted departmental review. No grant implies access to another department. The database operator command records the DB login and action. Use individual operator credentials. No public role mutation API exists.

The integration tests use a separate empty, migrated HF_TEST_DATABASE_URL. Supabase Auth HTTP responses are simulated. Live anonymous login, invitations, MFA and provider callbacks require separate deployment verification.

## Milestone 5 | AI infrastructure

Put GEMINI_API_KEY and GROQ_API_KEY in the root .env. GEMINI_MODEL defaults to gemini-3.5-flash-lite. GROQ_MODEL defaults to openai/gpt-oss-120b. Use a strict structured-output model for the Groq adapter and response models that both providers support. The caller must explicitly opt into Groq fallback for text that may be sent to both providers. Temporary failures and invalid structured responses can trigger one fallback. Media requests use Gemini. The services consuming the result remain responsible for policy checks and writes.

Local E5 uses pinned ONNX weights and tokenizer, CPU inference, masked mean pooling and normalization. The first run downloads public model artifacts. Cached inference runs locally. Store VERSION with each vector index and use the same version for queries and passages. Validate multilingual retrieval on the real corpus during the RAG milestone.

From backend with the project virtual environment active, run these checks.

```powershell
python -m pip install -r requirements.txt
python -m scripts.check_ai
python -m scripts.check_ai --provider gemini
python -m scripts.check_ai --provider groq
```

The provider flags make live calls using synthetic text. The workflow flag checks the Gemini-first entry point. Automated tests exercise fallback without intentionally causing provider outages.

Set OBSERVABILITY_ENABLED=true and provide LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY to export traces. LANGFUSE_BASE_URL selects the project region. The smoke trace includes a named retrieval tool, its top matches and a synthetic result check. With a provider flag it also includes the model, latency, token counts when returned and validation result. Tracing defaults to false. The graph disables automatic LangSmith export and sends only selected fields to Langfuse. Keep keys and private payloads out of logs and traces.


## Milestone 6 | Guest web draft intake

Configure Supabase Auth, the seeded database and GEMINI_API_KEY as above. Set MOCK_INTEGRATIONS=false in the backend environment to allow live extraction. The text intake workflow sends the latest message and relevant draft fields to Gemini, so use synthetic complaints for shared development demos. The existing mock setting disables provider calls and returns a retryable error for new turns.

Use the verified guest access token to call POST /api/intake/messages and GET /api/intake/sessions/{id}. See the [intake walkthrough](../docs/api.md). Use a disposable migrated database for tests that set HF_TEST_DATABASE_URL. Provider calls in that suite are simulated. The draft is saved before a response is returned.
