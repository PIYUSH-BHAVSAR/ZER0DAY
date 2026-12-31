# Frontend deployment on Vercel

Deploy the React/Vite frontend after the [Docker backend](Backend_Docker_Deployment.md) has a reachable HTTPS URL. A Vercel page cannot use the Docker host's local-only API address.

## Import the project

1. In Vercel, create a project by importing [PIYUSH-BHAVSAR/hackfusion](https://github.com/PIYUSH-BHAVSAR/hackfusion) with `main` as its production branch.
2. Set **Root Directory** to `ZER0DAY/01_Source_Code/Frontend` and set the Node.js version to **24.x** in the project settings. [Vercel monorepo root directory](https://vercel.com/docs/monorepos)
3. Select **Vite**. The included [vercel.json](../01_Source_Code/Frontend/vercel.json) configures `npm ci`, `npm run build`, the `dist` output and the SPA rewrite so direct links such as `/citizen/track` can load. [Vercel Vite setup](https://vercel.com/docs/frameworks/frontend/vite)

## Set build-time environment variables

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | Public Docker API URL with the `/api` suffix, such as `https://api.example.com/api` |
| `VITE_SUPABASE_URL` | Supabase project URL used by the Docker backend |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable browser key for the same project |
| `VITE_DASHBOARD_API_MODE` | `real` for staff dashboards and public requests against the deployed API |

Set the variables for the Preview and Production environments you plan to use, and redeploy when a value changes. Keep database credentials, service-role keys, and provider tokens on the backend. Vite exposes its prefixed values to the browser. [Vercel environment variables for Vite](https://vercel.com/docs/frameworks/frontend/vite#environment-variables)

## Verify the deployed pair

1. Add the actual Vercel origin to the Docker API's `CORS_ORIGINS` and restart or redeploy the API.
2. Visit `https://<api-host>/api/health` and confirm the response is JSON with `status: ok`.
3. Open the Vercel app and refresh a deep link such as `/citizen/track`. In browser developer tools, check that the public dashboard calls the configured HTTPS API and receives JSON.
4. Test guest intake using Supabase anonymous sign-in, then sign in with an invited staff account and verify its API-backed role grant.
5. Put the deployment URL in the [submission README](../02_Documentation/README.md#submission-links).

[Backend deployment](Backend_Docker_Deployment.md) · [Environment reference](Environment_Configuration.md)

