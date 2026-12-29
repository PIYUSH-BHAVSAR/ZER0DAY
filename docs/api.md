# API review

Only GET /api/health is implemented. Generate the baseline with `python -m scripts.openapi` from backend. All paths and examples below are proposals from contract section 5. Approve request, response and error schemas, scopes and fixtures with affected owners before business implementation. P is Piyush, A is Arjan and S is Shweta.

| Method and path | Owner | Consumers |
|---|---|---|
| POST /api/intake/messages | P | A (web and adapters via service) |
| GET /api/intake/sessions/{id} | P | A |
| POST /api/intake/sessions/{id}/confirm | P | A |
| POST /api/channels/ivr/webhook | A | telephony |
| POST /api/channels/whatsapp/webhook | A | WhatsApp |
| GET /api/categories; GET /api/departments | P | A/S, scoped |
| GET /api/grievances; GET /api/grievances/{id} | P | A/S, scoped; list proposed |
| GET /api/grievances/history; GET /api/incidents/{id} | P | S, staff-scoped |
| GET /api/department/work-orders | P | S |
| PATCH /api/work-orders/{id}/status | P | S |
| POST /api/work-orders/{id}/transfer | P | S |
| POST /api/grievances/{id}/evidence | P | A/S, stage/role guarded |
| POST /api/feedback/{token} | P | A, signed/authenticated |
| POST /api/admin/policies/validate; POST /api/admin/policies/apply | P | S |
| GET /api/admin/analytics; GET /api/admin/hotspots | P | S |
| GET /api/admin/audit-logs; GET /api/super-admin/health | P | S |
| POST /api/demo/clock/advance | P | S, demo super-admin only |
| POST /api/mock-webhook | P | internal authorized mock action |
| GET /api/public/grievances; GET /api/public/stats | P | S, anonymous safe projection |

Additional required contracts to agree early: auth/login/session/current-user, staged draft attachments, identity linking, citizen feedback preview, secure evidence read, reviewer queues/actions, per-level SLA configuration, policy version list, alerts and technical metrics. Mark unimplemented endpoints explicitly; never present an unimplemented operation as success.

### 5.1 Serialization

- JSON UTF-8, snake_case field names, opaque text IDs, boolean values as booleans, ISO 8601 UTC timestamps; display IST in UI. Use versioned enum strings and validated Pydantic schemas; generated frontend DTOs are read-only.
- Use HTTP semantics: 200/201 successful, 202 accepted for asynchronous operations (include processing state/reference), 400 bad request, 401 unauthenticated, 403 forbidden, 404 absent/inaccessible where appropriate, 409 state/revision/idempotency conflict, 422 validation, 429 rate limit, 503 transient provider unavailable.
- List response: `items`, `total`, `page`, `page_size` (or agree existing cursor pagination, not both arbitrarily).
- Success payload is a typed endpoint DTO, not arbitrary LLM output. Include correlation ID via response header and body where useful. Error payload is consistent, e.g.:

```json
{
  "code": "STALE_DRAFT",
  "message": "Your draft has changed. Review the current version.",
  "fields": {"revision": "Refresh and confirm again"},
  "retryable": false,
  "correlation_id": "req-demo-001"
}
```

- Map framework/Pydantic errors into the same safe envelope. Never expose traces, secrets or unrestricted objects.
- Breaking change = remove/rename field, change type/meaning/requiredness, enum semantics, auth, route or status behavior. Announce in integration channel, log change, update OpenAPI, fixtures, generated clients and affected tests in coordinated PR(s). Both affected consumers approve before merge. Add optional fields rather than breaking existing consumers where possible.

### 5.2 Initial normalized intake contract

Illustrative DTO, subject to Gate 0 approval; citizen identity is derived from verified context, never trusted from caller JSON.

```json
{
  "session_id": null,
  "channel": "web",
  "message_id": "client-message-uuid",
  "language": "mr",
  "text": "Three days without water supply",
  "attachments": []
}
```

Response fields: `session_id`, `assistant_message`, `draft`, `missing_fields`, `schema_version`, `revision`, `ready_to_confirm`, `correlation_id`. Draft includes original facts, category suggestion, description, location, duration, urgency, severity, affected population, attachments and dynamic `custom_fields`. Unknowns remain null or explicitly unknown. Category suggestion is not final policy classification. Browser and adapters follow backend missing-field logic.

Confirm request:
```json
{
  "revision": 3,
  "schema_version": 1,
  "client_submission_id": "stable-client-generated-uuid",
  "confirmed": true
}
```
Return real `grievance_id`, `status`, `submitted_at`, `correlation_id` and relevant citizen-safe information or an honest pending state. If schema/revision changed, return conflict and updated review details; preserve draft, obtain confirmation again. Idempotent retry of the same confirmed submission returns the same reference. Different payload for the same idempotency key is a conflict.

### 5.4 Staff and public contracts

Work order returns ID, permitted owner/department, action, status, dependency IDs/states, due_at, priority, allowed_actions and version. Progress/transfer requests use explicit commands and expected version where concurrency matters. Server enforces transition/dependency checks; on success refetch or update from returned server state. For RAG show case/document ID, source/title/page where applicable, score (similarity not probability), resolution context, recommendation and short rationale. Return only authorized evidence. Public DTOs must be separate allowlists, not raw staff/grievance DTOs with UI-hidden fields.
