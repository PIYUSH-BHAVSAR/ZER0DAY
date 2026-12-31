# Backend deployment with Docker

Build the FastAPI image from [01_Source_Code](../01_Source_Code). The container runs Uvicorn directly and listens on port 8000 by default. Docker Compose starts PostgreSQL with pgvector, runs migrations and imports the synthetic seed pack before starting the API. No tunnel is needed.

## Boot the backend and database with Compose

From `ZER0DAY/01_Source_Code`:

```powershell
Copy-Item Other_Files/.env.example .env.deploy
```

Set a unique `POSTGRES_PASSWORD` in `.env.deploy` and leave `DATABASE_URL` empty to use the included PostgreSQL service. For a local smoke test, set `MOCK_INTEGRATIONS=true` and leave provider credentials blank. On Linux/macOS use `cp` for the copy.

```sh
docker compose -f compose.deploy.yml --env-file .env.deploy up --build -d --wait
docker compose -f compose.deploy.yml --env-file .env.deploy ps -a
curl http://localhost:8000/api/health
```

Expect `{"status":"ok"}`. The `init` container should exit successfully after migrating and seeding. Open [local Swagger](http://localhost:8000/docs). Set `BACKEND_PORT` to use a different host port. The API binds to the host loopback address by default and the database stays on the Compose network. Set `BACKEND_BIND` only when the host architecture requires an interface other than loopback.

For AI retrieval, populate the two collections once on the running API container. The first run needs access to the configured embedding model repository.

```sh
docker compose -f compose.deploy.yml --env-file .env.deploy exec api python -m scripts.reindex_history
docker compose -f compose.deploy.yml --env-file .env.deploy exec api python -m scripts.municipal_rag ingest
```

Use `docker compose -f compose.deploy.yml --env-file .env.deploy logs init api` for startup errors. Use the same Compose options with `down` to stop the services and preserve the volumes. The dependency checks wait for healthy PostgreSQL and a successful initialization task. [Docker Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/)

## Run or deploy the standalone image

Build from `ZER0DAY/01_Source_Code`:

```sh
docker build -f Dockerfile.deploy -t zer0day-api:local .
```

Provide a PostgreSQL database with pgvector and a runtime `DATABASE_URL`. Use a fresh database if importing the demo seed. A standalone container running on Docker Desktop can reach a host database through `host.docker.internal`. An image deployed on a container platform needs a database endpoint reachable from that platform. Store credentials as runtime secrets, outside the image and repository.

```sh
docker run --rm --env-file .env.deploy zer0day-api:local python -m alembic upgrade head
docker run --rm --env-file .env.deploy zer0day-api:local python -m scripts.seed
docker run -d --name zer0day-api --restart unless-stopped --env-file .env.deploy -p 127.0.0.1:8000:8000 -v zer0day-uploads:/srv/uploads zer0day-api:local
```

Rerun the migration as a release task before upgrading the API. The seed command is for evaluation environments and can be omitted when the database already has its own data. Run the indexing commands above as one-off tasks if the service needs newly seeded RAG indexes.

For a cloud image deployment, configure the build context as `ZER0DAY/01_Source_Code` and the Dockerfile as `Dockerfile.deploy`, or publish the image to a registry your host can pull from. Replace the sample registry and repository with yours.

```sh
docker tag zer0day-api:local registry.example.com/your-team/zer0day-api:1.0
docker push registry.example.com/your-team/zer0day-api:1.0
```

On the container host, choose the published image tag. Set the service target port to 8000 or inject `PORT` to match the host. Use `/api/health` for liveness. Attach a persistent mount for `/srv/uploads` writable by UID 10001. Start with one application replica if using local upload storage.

Expose the API through the container platform's HTTPS endpoint, or a domain and TLS reverse proxy on your Docker host. Set `CORS_ORIGINS` to the exact Vercel origin, such as `https://zer0day.example.vercel.app`. Separate approved preview and production origins with commas. Use `APP_ENV=production`, `DEMO_MODE=false`, and `CHANNEL_SIMULATORS_ENABLED=false` for a public deployment. To run real intake set `MOCK_INTEGRATIONS=false` and configure the required Supabase and AI providers.

## Deploy the GitHub source on Render

Create a Render **Web Service** from the GitHub branch that contains `ZER0DAY`. Choose the Docker runtime. Set **Root Directory** to `ZER0DAY/01_Source_Code`, **Dockerfile Path** to `./Dockerfile.deploy`, **Docker Build Context** to `.`, and **Health Check Path** to `/api/health`. Leave the Docker Command field empty to use the image's startup command. The image reads the port Render sets in `PORT`. [Render Docker setup](https://render.com/docs/docker) · [Render monorepo paths](https://render.com/docs/monorepo-support)

Set a PostgreSQL connection string with pgvector in Render's `DATABASE_URL` environment variable. Configure Supabase, AI credentials and the remaining backend settings privately. Apply `python -m alembic upgrade head` once before the first deploy and as a release step on upgrades. A paid Render service can use the pre-deploy command. If that's unavailable, use the standalone Docker migration command above with a separate, private env file pointing at the intended hosted database. For a fresh evaluation database, optionally run the seed and retrieval indexing commands once.

After creating and linking the service in Render, pushes to its selected branch can trigger deploys. To redeploy manually with the [Render CLI](https://render.com/docs/cli):

```sh
render login
render services
render deploys create <render-service-id> --wait
```

Use the resulting HTTPS origin in Vercel as `VITE_API_BASE_URL=https://<render-service>.onrender.com/api`. Set Render's `CORS_ORIGINS` to the exact deployed Vercel origin and redeploy the backend.

[Frontend on Vercel](Frontend_Vercel_Deployment.md) · [Environment reference](Environment_Configuration.md)


