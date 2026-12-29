# Phase 0 initialization report

## Starting point and scope

The workspace contained five untracked Markdown documents and no source, dependencies, database configuration or AGENTS.md. Git initially resolved to the user profile on main. Initialized a project-local repository on main without touching parent history. No staging, commits, remote branches, pushes or merges. No existing file was modified. DEVELOPMENT_CONTRACT.md links to the supplied numbered original to preserve one authoritative text. Contract v1.1 is pending team approval.

## Verification

| Check | Result |
| --- | --- |
| Layout | All 116 contract directories represented in Git inventory. Verified package markers under backend/app. Added public hooks per request. |
| Python 3.11 | Clean virtual environment, pip check, Ruff lint and format passed. Imported 52 app submodules without circular import failures. |
| FastAPI | Uvicorn served health and Swagger with HTTP 200. Two pytest tests passed including settings override and live OpenAPI comparison. Starlette warned about future removal of httpx TestClient support. |
| Frontend | Node 24, ESLint, Prettier, TypeScript and Vite production build passed. Six Vitest route renders passed. Vite served all six URLs over HTTP. No interactive browser acceptance test. |
| Infrastructure | Compose validated, built both images and started all three services with isolated ports and volume. Direct and Vite-proxied health returned ok. Test services and temporary volume removed. Docker Desktop was started for validation. |
| Database | PostgreSQL 16 accepted a live SQL query returning vector extension version 1.0.0. Alembic current ran in backend, heads empty, offline upgrade produced an empty transaction. No business migrations or tables. |
| Configuration | Blank Compose password rejected. Git ignores root and frontend .env and backend .env.local. No provider credentials or calls. |
| Automation | CI prepared but not run on GitHub. No verified handles, so CODEOWNERS is comments only. Use manual review. npm flagged ESLint 9 as unsupported. Coordinate an upgrade with the shell owner. |

## Handoffs and dependencies

No missing runtime dependency blocked the local foundation. The original organizer brief, extensions, source CSVs, approved municipal PDFs and later policy files were absent. Providers remain undecided. Business schemas, fixtures, auth and role rules still require team review. No business endpoints, agents, retrieval, scheduler or integrations run.

1. Piyush should propose the shared identity, intake, confirmation, work order and error schemas with synthetic fixtures for approval.
2. Arjan should review private sessions, offline retries, consent, attachment references and channel delivery outcomes with Piyush.
3. Shweta should confirm shared navigation and API errors with Arjan, then review department permissions and public redaction with Piyush.

## Ownership and reproducible commands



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


## Complete source inventory

153 new files. Every unmarked file below is new. Five original files are marked. Excludes Git internals, local dependencies, caches and build output.

```text
Hackfusion_V2/
  .env.example
  .github/
    CODEOWNERS
    pull_request_template.md
    workflows/
      ci.yml
  .gitignore
  AGENTS.md
  ARJAN.md [original]
  backend/
    .dockerignore
    alembic.ini
    app/
      __init__.py
      agents/
        __init__.py
        decision/
          __init__.py
        intake/
          __init__.py
        verification/
          __init__.py
      api/
        __init__.py
        admin/
          __init__.py
        channels/
          __init__.py
          router.py
        router.py
        superadmin/
          __init__.py
      core/
        __init__.py
        config.py
        database.py
        exceptions.py
        logging.py
      integrations/
        __init__.py
        ai/
          __init__.py
        channels/
          __init__.py
          delivery/
            __init__.py
          ivr/
            __init__.py
          simulators/
            __init__.py
          speech/
            __init__.py
          whatsapp/
            __init__.py
        mock_webhooks/
          __init__.py
        observability/
          __init__.py
        ports/
          __init__.py
        storage/
          __init__.py
      jobs/
        __init__.py
      main.py
      models/
        __init__.py
      rag/
        __init__.py
        historical/
          __init__.py
        municipal/
          __init__.py
      repositories/
        __init__.py
      schemas/
        __init__.py
      services/
        __init__.py
        analytics/
          __init__.py
        audit/
          __init__.py
        classification/
          __init__.py
        escalation/
          __init__.py
        evidence/
          __init__.py
        feedback/
          __init__.py
        grievances/
          __init__.py
        incidents/
          __init__.py
        intake/
          __init__.py
        notifications/
          __init__.py
        policy/
          __init__.py
        priority/
          __init__.py
        public/
          __init__.py
        resolution/
          __init__.py
        sla/
          __init__.py
        work_orders/
          __init__.py
    Dockerfile
    migrations/
      env.py
      script.py.mako
      versions/
        .gitkeep
    pyproject.toml
    README.md
    requirements.txt
    scripts/
      init.sql
      openapi.py
    tests/
      channels/
        .gitkeep
      core/
        test_foundation.py
      integration/
        .gitkeep
  contracts/
    api-changelog.md
    events.md
    fixtures/
      admin/
        .gitkeep
      citizen/
        .gitkeep
      department/
        .gitkeep
      errors/
        .gitkeep
      public/
        .gitkeep
      super-admin/
        .gitkeep
    openapi.json
    status-transitions.md
  data/
    fixtures/
      .gitkeep
    municipal_pdfs/
      .gitkeep
    seed/
      .gitkeep
  DEVELOPMENT_CONTRACT (2).md [original]
  DEVELOPMENT_CONTRACT.md
  docker-compose.yml
  docs/
    api.md
    architecture.md
    citizen-channels.md
    dashboards.md
    decisions/
      .gitkeep
    demo-scenarios.md
    INITIALIZATION_REPORT.md
    integration-checklist.md
  frontend/
    .dockerignore
    .env.example
    Dockerfile
    eslint.config.js
    index.html
    package-lock.json
    package.json
    public/
      .gitkeep
    README.md
    src/
      app/
        routes.ts
      App.tsx
      features/
        admin/
          api/
            .gitkeep
          components/
            .gitkeep
          hooks/
            .gitkeep
          pages/
            .gitkeep
          routes.tsx
          tests/
            .gitkeep
        citizen/
          api/
            .gitkeep
          components/
            .gitkeep
          hooks/
            .gitkeep
          i18n/
            .gitkeep
          offline/
            .gitkeep
          pages/
            .gitkeep
          routes.tsx
          state/
            .gitkeep
          tests/
            .gitkeep
        department/
          api/
            .gitkeep
          components/
            .gitkeep
          hooks/
            .gitkeep
          pages/
            .gitkeep
          routes.tsx
          tests/
            .gitkeep
        public/
          api/
            .gitkeep
          components/
            .gitkeep
          hooks/
            .gitkeep
          pages/
            .gitkeep
          routes.tsx
          tests/
            .gitkeep
        super-admin/
          api/
            .gitkeep
          components/
            .gitkeep
          hooks/
            .gitkeep
          pages/
            .gitkeep
          routes.tsx
          tests/
            .gitkeep
      main.tsx
      shared/
        api/
          client.ts
          generated/
            .gitkeep
        auth/
          .gitkeep
        components/
          Pending.tsx
        hooks/
          .gitkeep
        styles/
          global.css
        utils/
          .gitkeep
    tests/
      routes.test.tsx
    tsconfig.json
    vite.config.ts
  PIYUSH.md [original]
  PROJECT_CONTEXT.md [original]
  README.md
  SHWETA.md [original]
  tests/
    e2e/
      .gitkeep
```
