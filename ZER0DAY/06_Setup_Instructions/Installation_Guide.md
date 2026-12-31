# Installation guide

For a one-command backend and PostgreSQL boot, follow [Backend deployment with Docker](Backend_Docker_Deployment.md). It builds directly from the submission layout and runs migrations and demo seeding. For hosting the frontend, follow [Frontend deployment on Vercel](Frontend_Vercel_Deployment.md). The steps below are for running the full app locally.

Use Python 3.11, Node.js 24 with npm, and Docker Compose v2 with Linux containers. Commands start inside the ZER0DAY folder. The packaging helper recreates the original case-sensitive runtime layout in a new folder, so the existing Compose paths, Alembic migrations and seed scripts work on Windows and Linux.

```powershell
python 06_Setup_Instructions/Prepare.py
Set-Location ../zer0day-run
Copy-Item .env.example .env
```

Set a fresh local `POSTGRES_PASSWORD` in `.env`. Keep `DATABASE_URL` empty to use the local database. Choose a unique Compose project name and set an unused `DB_PORT` if you already run Postgres.

## Option A · Full Compose smoke test

```powershell
docker compose -p zer0day config --quiet
docker compose -p zer0day up --build -d --wait
docker compose -p zer0day exec backend alembic upgrade head
Invoke-RestMethod http://localhost:8000/api/health
```

Open [frontend](http://localhost:5173) and [Swagger](http://localhost:8000/docs). Health checks process liveness. Use Option B for seeded workflows and full provider configuration. The Compose image has a smaller configuration set and the backend build context excludes the corpus.

## Option B · Seeded hybrid run

Stop Option A first if running. Start Postgres from the reconstructed root and configure the [environment variables](Environment_Configuration.md). The Python process and browser run on your host.

```powershell
docker compose -p zer0day up -d --wait db
Set-Location backend
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
.venv/Scripts/python -m alembic upgrade head
.venv/Scripts/python -m scripts.seed
.venv/Scripts/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Before running Uvicorn, run `.venv/Scripts/python -m scripts.reindex_history` and `.venv/Scripts/python -m scripts.municipal_rag ingest` to populate retrieval. The first embedding run can fetch a model. Municipal ingestion uses the manifest and approved material under `data/municipal_pdfs`.

In a second terminal from `zer0day-run`:

```powershell
Set-Location frontend
Copy-Item .env.example .env.local
$env:API_PROXY_TARGET = 'http://127.0.0.1:8000'
npm.cmd ci
npm.cmd run dev
```

On Linux/macOS use `.venv/bin/python`, `npm`, `cp`, and `export API_PROXY_TARGET=http://127.0.0.1:8000`. For live staff workflows, obtain invited Supabase users and provision roles with `python -m scripts.staff --help` from the backend. The account must exist locally before granting a role. Citizen web guest sessions require Supabase anonymous sign-in support for the configured project.

## Checks and shutdown

- From `backend`: `python -m pytest -q` with the virtual environment active. Use the [two-database test instructions](../04_Test_Cases/README.md) for the full PostgreSQL suite.
- From `frontend`: `npm test` and `npm run build`. The frontend fixture mode is available in the Vite dev server.
- Stop native processes with Ctrl+C. From the reconstructed root use `docker compose -p zer0day down` to stop containers and keep the data volume.

[Environment reference](Environment_Configuration.md) · [Evaluator walkthrough](../03_Demo/README.md)


