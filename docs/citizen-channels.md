# Citizen channels | Arjan

## Phase 01 API proposal

Arjan owns citizen input, draft review, private tracking, feedback and channel delivery adapters. This phase supplies TypeScript calls and an in-memory fixture. The /citizen page remains a placeholder. Voice, camera, location capture, offline sync, IVR, WhatsApp and delivery providers are deferred.

**Verified in source** — [FastAPI router](../backend/app/api/router.py) and [OpenAPI](../contracts/openapi.json) expose only `GET /api/health` returning `{"status":"ok"}`. There are no published citizen DTOs or authentication utilities. Use synthetic data only.

**Pending backend integration** — all seven rows below are proposals. Import named functions from [citizenApi.ts](../frontend/src/features/citizen/api/citizenApi.ts). [Local types](../frontend/src/features/citizen/api/contracts.ts) are provisional.

| Function | Proposed request | Example result |
| --- | --- | --- |
| sendMessage(payload) | POST /api/intake/messages | Session below |
| getSession(id) | GET /api/intake/sessions/{id} | Latest session |
| confirmGrievance(id, payload) | POST /api/intake/sessions/{id}/confirm | Receipt below |
| getCategories() | GET /api/categories | `{"items":["Water Supply"],"page":1,"page_size":1,"total":1,"simulated":true}` |
| getGrievance(id) | GET /api/grievances/{id} | Private detail below |
| submitEvidence(id, payload) | POST /api/grievances/{id}/evidence with `{"attachment_id":"demo-file"}` | `{"accepted":true,"simulated":true}` |
| submitFeedback(token, payload) | POST /api/feedback/{token} with `{"resolved":false,"comment":"Still dry"}` | `{"accepted":true,"simulated":true}` |

## Run locally

Use the existing frontend. From the repository root run `cd frontend` and `npm ci`. Set these public values in frontend/.env.local and restart `npm run dev` after changes.

```dotenv
VITE_USE_MOCK_API=true
VITE_API_BASE_URL=http://localhost:8000/api
```

- Development with the flag set to true needs no backend or base URL. All fixture successes carry `simulated: true`. Reloading clears sessions and cases. No municipal registration, upload or feedback delivery occurs.
- Set the flag to false or omit it for the shared HTTP client. Production builds always use HTTP. Include /api once in the base URL. Compose already uses /api through its proxy. No automatic fallback to fixtures. Never put secrets into VITE variables.
- Run `npm test -- src/features/citizen` to exercise both modes without a server. HTTP tests intercept fetch. Use `npm run lint` and `npm run build` for frontend checks.

## Simulated walkthrough

Use en (English), hi (Hindi) or mr (Marathi) and web, ivr or whatsapp. Fixture prompts are English only. Send an opaque session ID or null for a new mock session. Generate a distinct message UUID per turn and preserve it and the payload on retry.

```json
{"session_id":"SESSION-DEMO-1","message_id":"19a5a791-394c-49ce-b5d8-b0ba9e41c11b","channel":"web","language":"en","text":"No water","attachments":[]}
```

The first turn returns a recoverable draft.

```json
{"session_id":"SESSION-DEMO-1","response_text":"Simulation: please provide your locality or nearest landmark.","draft":{"description":"No water","category":"Water Supply","location":null},"missing_fields":["location"],"schema_version":"v1","revision":1,"ready_for_confirmation":false,"correlation_id":"demo-request-1","simulated":true}
```

Send “Demo Square” with the returned session ID and a fresh message UUID. The fixture treats subsequent messages as location updates. Revision 2 has an empty missing_fields array and ready_for_confirmation set to true. Only the fixture assumes a water issue and asks for location. FastAPI controls real categories, draft fields, questions, schema versions and readiness.

After explicit review, confirm the exact revision and schema. Generate a submission UUID once and reuse the identical body for retries.

```json
{"confirmed":true,"revision":2,"schema_version":"v1","client_submission_id":"b86d1398-e4b6-490d-b81a-69b221daf4ee"}
```

An identical retry returns the same receipt. Reusing a successful key with changed input causes IDEMPOTENCY_CONFLICT. On STALE_DRAFT, retrieve and review the updated session and obtain fresh consent.

```json
{"grievance_id":"DEMO-GRV-001","status":"submitted","message":"Simulation only. No municipal registration occurred.","simulated":true}
```

Use the returned reference for tracking. Only FastAPI can issue real IDs.

```json
{"grievance_id":"DEMO-GRV-001","description":"No water","category":"Water Supply","department":"Demo Water Department","status":"assigned","timeline":[],"simulated":true}
```

## Errors and access

Calls reject with CitizenApiError. Example proposed backend envelope follows.

```json
{"code":"VALIDATION_ERROR","message":"Required information is missing.","fields":["location"],"correlation_id":"demo-request-2","retryable":false}
```

The client also accepts field-to-message maps and retains HTTP status when available. Invalid success bodies produce INVALID_RESPONSE. Missing configuration produces CONFIG_ERROR. Unstructured HTTP failures produce HTTP_ERROR. Test NETWORK_ERROR with mock text `/network-error` and VALIDATION_ERROR with blank text. Avoid logging bodies, private identifiers or feedback links.

The shared client currently supplies no authentication headers. Session IDs and tracking IDs confer no access. FastAPI must verify identity and ownership for each private operation and validate scoped, expiring feedback tokens. Mock mode provides no access control.

## Agreements needed

- **Piyush** — confirm auth and session creation, exact routes, private grievance list, status values, attachment staging/upload, feedback token scope and replay, notification events and delivery outcomes. Publish OpenAPI and fixtures including errors. Resolve [API review](api.md) differences before integration. Phase 01 uses response_text, ready_for_confirmation and string "v1" where the review suggests assistant_message, ready_to_confirm and numeric versions. Confirm draft shape, receipt timestamps and correlation IDs, pending responses and explicit confirmed flag.
- **Shweta** — confirm /citizen prefix, shared theme, public site link, shared API client and authentication/session utilities. Coordinate transport changes with Piyush and Arjan.
