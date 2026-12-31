# HackFusion | Grievance redressal

[Open the ZER0DAY submission README](ZER0DAY/README.md)

A civic prototype for multilingual complaint intake, municipal work coordination and private follow-up. Phase 0 provides a running FastAPI process, OpenAPI, six React route placeholders and PostgreSQL infrastructure. Authentication, business tables, AI, retrieval, channel integrations, scheduling and dashboards remain planned. Do not enter citizen data.

## Layout and ownership

Read [the contract](DEVELOPMENT_CONTRACT.md) section 3 for the directory map and [architecture](docs/architecture.md) for dependencies. One React application calls one FastAPI modular monolith. Only backend code accesses PostgreSQL with pgvector.

- Piyush Bhavsar owns backend core, shared API, authorization, SQLAlchemy and Alembic, data, all business services, three agents, historical and municipal RAG, notifications, scheduled jobs, analytics, observability, Compose and CI.
- Arjan Pathan owns frontend/src/features/citizen, backend/app/api/channels, backend/app/integrations/channels and channel tests. This covers offline, speech, IVR, WhatsApp, tracking, feedback UI and delivery adapters.
- Shweta Kidile owns the React shell, shared client and department, admin, super-admin and public features including officer evidence, policy and GIS views. Coordinate transport changes with both consumers.
- contracts/ holds generated API and fixture slots. data/ separates organizer seeds, approved PDFs and synthetic fixtures. docs/ and tests/e2e/ are coordinated across owners.

## Run with Docker

Use Git, Docker Desktop with Linux containers and Compose v2 or newer. Commands use PowerShell from the repository root. Run setup once. Preserve existing local settings.

```powershell
if (!(Test-Path .env)) {
  (Get-Content .env.example) -replace '^POSTGRES_PASSWORD=$', ("POSTGRES_PASSWORD=" + [guid]::NewGuid().ToString("N")) | Set-Content -Encoding ascii .env
}
docker compose -p hackfusion-local config --quiet
docker compose -p hackfusion-local up --build -d --wait
docker compose -p hackfusion-local exec backend alembic current
docker compose -p hackfusion-local exec db psql -U hackfusion -d hackfusion -c "SELECT extversion FROM pg_extension WHERE extname='vector'"
Invoke-RestMethod http://localhost:8000/api/health
```

Open [frontend](http://localhost:5173), [Swagger](http://localhost:8000/docs) or [OpenAPI](http://localhost:8000/openapi.json). Health indicates API liveness only. Compose proxies /api through Vite to backend on port 8000. Rebuild after source changes. Stop with `docker compose -p hackfusion-local down`. PostgreSQL persists in a project volume. The vector extension initializes on first creation. Keep the same password for that volume.

For the citizen text demo, set `MOCK_INTEGRATIONS=false` in the root `.env`. Live intake returns `INTAKE_UNAVAILABLE` when `MOCK_INTEGRATIONS=true`. Keep `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `WHATSAPP_PROVIDER`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, and `WHATSAPP_VERIFY_TOKEN` empty when outbound delivery is not intended. The scheduler starts during API startup even if `SCHEDULER_ENABLED=false`, so that variable does not disable delivery. The email and WhatsApp adapters send only when their configuration checks pass. Set `VITE_API_BASE_URL` to the running API's `/api` path. When using the Vite proxy, set it to `/api` and set `API_PROXY_TARGET` to that API's origin before starting Vite.

Use a different project name per checkout and unique DB_PORT, BACKEND_PORT and FRONTEND_PORT in .env when running stacks concurrently. For native clients connect to localhost on DB_PORT (5432 by default) using POSTGRES_DB, POSTGRES_USER and POSTGRES_PASSWORD. Native backend optionally accepts DATABASE_URL with postgresql+psycopg scheme. Never expose private configuration via VITE_ variables.

## Native development

Install Python 3.11 and Node 24 with npm. Use the same root .env setup above. Stop any full stack first. For local changes use the database alone and two terminals. Align CORS_ORIGINS and frontend/.env with any custom host ports.

```powershell
docker compose -p hackfusion-local up -d --wait db
Set-Location backend
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
.venv/Scripts/alembic current
.venv/Scripts/python -m uvicorn app.main:app --reload
```

```powershell
Set-Location frontend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd run dev
```

For liveness and placeholder-only work the database and Alembic commands can be skipped. All provider fields are reserved and may remain empty. No paid calls or scheduler run.

## Checks and workflow

```powershell
Set-Location backend
.venv/Scripts/ruff check .
.venv/Scripts/ruff format --check .
.venv/Scripts/python -m pytest
.venv/Scripts/alembic heads
Set-Location ../frontend
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Start feature/piyush-*, feature/arjan-*, feature/shweta-* or fix/* from updated develop once established. Request shared changes first. Approve [proposed interfaces](docs/api.md) with consumers before coding. Regenerate OpenAPI after authorized route changes with `.venv/Scripts/python -m scripts.openapi` in backend. Require passing checks and teammate review on PRs to develop. Promote reviewed releases to main. No automatic pushes or merges.
