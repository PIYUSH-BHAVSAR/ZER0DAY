# Environment configuration

For the deployable image, copy the backend template to `01_Source_Code/.env.deploy` or supply equivalent runtime secrets on your container host. Vercel frontend values belong in the Vercel project settings. See the [Docker guide](Backend_Docker_Deployment.md) and [Vercel guide](Frontend_Vercel_Deployment.md).

Use [the root template](../01_Source_Code/Other_Files/.env.example) as `.env` in the reconstructed runtime root and [the frontend template](../01_Source_Code/Frontend/.env.example) as `frontend/.env.local`. Supply values privately. Variables prefixed `VITE_` are visible in the browser bundle.

| Scope | Variables and behavior |
| --- | --- |
| PostgreSQL | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DB_HOST`, `DB_PORT`. Or set `DATABASE_URL` to the full direct/session PostgreSQL connection. Compose defaults to service `db` on port 5432. |
| Local web | `CORS_ORIGINS` lists frontend origins when accessing the API directly. `BACKEND_PORT` and `FRONTEND_PORT` set Compose host ports. Vite uses `VITE_API_BASE_URL=/api` with shell variable `API_PROXY_TARGET`, or the full backend API URL. |
| Web identity | Backend `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`. Frontend `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Enable anonymous users for guest entry and provision invited accounts and local role grants for staff. |
| Demo and fixtures | `APP_ENV=development`, `DEMO_MODE=true` for supported demo controls. To use the citizen UI fixture in Vite dev set `VITE_USE_MOCK_API=true`. Set `VITE_DASHBOARD_API_MODE=real` to use authorized staff and public endpoints. |
| AI and geocoding | Set `MOCK_INTEGRATIONS=false` for real web text intake. Configure `GEMINI_API_KEY`, `GROQ_API_KEY` and model overrides as available. `GOOGLE_MAPS_API_KEY` enables provider geocoding. Offline fixture runs require no model credentials. |
| Speech and IVR | `SARVAM_API_KEY`, `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`, `SARVAM_IVR_API_TOKEN`. Configure the Sarvam callback using the [IVR v2 guide](../01_Source_Code/Other_Files/docs/sarvam-ivr-v2.md). `CHANNEL_SIMULATORS_ENABLED` enables authenticated development simulators. |
| WhatsApp | `WHATSAPP_PROVIDER=meta_cloud` and the Meta token, phone-number ID, app secret and verification token as required by the adapter. `WHATSAPP_CASE_UPDATES_ONLY` restricts mode. Provider templates and a reachable callback are needed for live testing. See [citizen channels](../01_Source_Code/Other_Files/docs/citizen-channels.md). |
| Email and SMS | Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_USE_TLS` for authorized review email. Treat SMS as simulated unless configured delivery is independently verified. |
| Tracing | `OBSERVABILITY_ENABLED=true`, `LANGFUSE_BASE_URL`, `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`. Share a sanitized synthetic trace link once verified. |
| Attachments | `INTAKE_UPLOAD_DIR` selects private local storage. Use a writable path and restrict external access. |
| Test DB | `HF_TEST_DATABASE_URL` opts into destructive integration fixtures. The IVR v2 suite uses the separate opt-in `HF_TEST_IVR_V2_DATABASE_URL`. Follow the [two-database instructions](../04_Test_Cases/README.md). |

The scheduler starts with the API. Keep SMTP credentials and Meta settings empty for local runs that should avoid outbound provider delivery. Use the native backend option to load all settings from the runtime root; the provided Compose service passes a subset.

[Setup](Installation_Guide.md) · [Technical README](../02_Documentation/README.md)


