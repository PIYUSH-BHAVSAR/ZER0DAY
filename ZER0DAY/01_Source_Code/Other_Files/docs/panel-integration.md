# Frontend and backend panel integration

This guide covers the implemented HTTP surface. See the [generated method, input and output table](panel-api-reference.md) and [OpenAPI](../contracts/openapi.json) for exact schemas. [Proposed OpenAPI](../contracts/openapi.proposed.json) is for review only. Do not call proposed routes as if they were live.

## Panel ownership and calls

| Panel | Consumer | Calls | Behavior |
|---|---|---|---|
| Citizen | Arjan | Auth me/contact, intake messages, session, attachments, confirm | Keep draft revision and show the full summary before confirmation. |
| Department | Shweta | Work orders, status, transfer, evidence list/upload/review/image, SLA | Render authorized work and refetch after mutations. |
| Admin | Shweta | Analytics, hotspots, audit logs | Show counts and hypotheses with their limitations. |
| Super-admin | Shweta | Health, demo clock | Show missing metrics as unavailable. Demo clock is restricted. |
| Public | Shweta | Public grievances and stats | Anonymous aggregates only. Empty results can mean suppression. |
| Channel adapters | Arjan | Meta webhook and development simulators | Server-to-server verification. Browsers must never call with provider secrets. |
| Backend | Piyush | All routes and services | Enforce permissions, policy, transactions and audit on the server. |

## Request flow

```mermaid
flowchart TD
  C[Citizen web or verified channel] --> I[Intake session and confirmation]
  I --> R[Historical and municipal retrieval]
  R --> P[Decision and policy gate]
  P --> H[Human review when required]
  P --> W[Grievance incident and work orders]
  W --> E[Officer progress and evidence review]
  E --> N[Outbox and scheduler]
  W --> A[Admin analytics and audit]
  W --> S[Privacy-filtered public aggregates]
  I --> T[Langfuse sanitized spans]
  P --> T
  E --> T
  N --> T
  T --> U[Super-admin health]
```

The diagram shows backend responsibilities. Protected HTTP calls require authorization. A completed span means the function returned. The persisted state and policy outcome determine the actual result.

## Browser transport

Use the Supabase user access token for protected calls. Anonymous Supabase sessions can use citizen intake. Staff grants come from the backend. Public endpoints need no token. Configure the API base URL in the frontend environment and allow its origin in backend CORS settings.

```ts
async function api<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw { status: response.status, error };
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
```

API_BASE is the backend origin, without a trailing slash. Supply types from the OpenAPI components. For private image responses use an authenticated fetch and a temporary object URL, then revoke it. Avoid logging tokens, complaint text and tracking secrets.

## Example calls

### Citizen intake

POST `/api/intake/messages` with a fresh message ID.

```json
{"session_id":null,"message_id":"turn-001","channel":"web","language":"mr","text":"नांदेडमध्ये पाण्याची पाइपलाइन फुटली आहे.","attachments":[]}
```

The response is `SessionView` with `session_id`, `assistant_message`, `draft`, `missing_fields`, `schema_version`, `revision` and `ready_to_confirm`. Send follow-ups with the returned session ID and a new message ID. Resume using GET `/api/intake/sessions/{id}`. Stage attachments through the session attachment endpoint using multipart data as specified in OpenAPI.

Once the citizen approves, POST `/api/intake/sessions/{id}/confirm` with the latest revision and schema version.

```json
{"revision":2,"schema_version":1,"client_submission_id":"b15608f5-e249-43cb-baca-126ae8df4cf3","confirmed":true}
```

The `Receipt` includes grievance ID, reference, status and submission time. Keep the same submission ID on network retry. The tracking secret is returned once and may be null on replay. A stale revision needs a fresh review.

### Department board

GET `/api/work-orders` returns the scoped board. PATCH `/api/work-orders/{order_id}/status` sends `StatusChange` with the current `revision` and requested `status`. The response is `OrderView`. Use the current revision for POST `/api/work-orders/{order_id}/transfer` with `destination` and `reason`. Backend checks transitions and permissions.

GET or POST `/api/work-orders/{order_id}/evidence` lists or submits evidence. POST `/api/work-orders/{order_id}/evidence/{evidence_id}/review` takes `revision`, `approve` and `reason`. Read images through the authorized image endpoint. GET `/api/grievances/{grievance_id}/sla` supplies SLA context.

### Analytics and public transparency

GET `/api/admin/analytics?start=<UTC timestamp>&end=<UTC timestamp>` returns counts for submissions in the range. Overdue is evaluated at request time. At-risk counts reflect recorded prediction alerts. Mean resolution hours can be null.

```json
{"correlation_id":"b15608f5-e249-43cb-baca-126ae8df4cf3","start":"2026-12-01T00:00:00Z","end":"2026-12-31T00:00:00Z","grievances":12,"incidents":9,"overdue":2,"at_risk":1,"completed":4,"mean_resolution_hours":20.5}
```

GET `/api/admin/hotspots?page=1&page_size=20` returns recurring incident groups and possible inspection hypotheses. Historical IDs are grievance UUIDs for authorized staff. GET `/api/admin/audit-logs` returns a paginated sanitized audit projection.

GET `/api/public/grievances?page=1&page_size=20` returns grouped area, category, department, status and elapsed days. GET `/api/public/stats` returns visible and resolved counts. Groups smaller than three and sensitive cases are excluded. Counts describe visible groups only.

### Technical panel

GET `/api/super-admin/health` returns pending jobs, demo mode, delivery mode and Langfuse usage metrics. Calls count structured generations over the preceding 24 hours. Tokens and estimated cost are null when unavailable, incomplete or the bounded observation query is truncated. Cost is provider-reported where available. Delivery mode reflects backend configuration, and does not prove delivery.

POST `/api/demo/clock/advance` is restricted to demo super-admin use. Send `grievance_ids` and `hours` from 1 to 720. Use only isolated demo cases.

The [sanitized public synthetic trace](https://cloud.langfuse.com/project/cmy961sfc01ruad0jxbcyp6rw/traces/d11b8c5faa4bebfac00c613800cb627b) demonstrates trace sharing. It is a standalone synthetic example. Do not publish real citizen traces.

## Handling failures

Treat 401 as an expired or missing session and 403 as insufficient permission. A 404 can hide private resources. On 409 refetch the current revision before retrying. Show validation errors for 422. Preserve drafts on 503 and retry safely. Some FastAPI validation errors use `detail` while business errors use the shared error envelope. Render timestamps in IST if desired and retain UTC on the wire.

## Verification and handoff

Regenerate the reference with `python -m scripts.panel_reference` from backend after generating OpenAPI with `python -m scripts.openapi`. Panel examples are illustrative. Milestone 16 covers full end-to-end testing, live provider checks, security and browser integration.
