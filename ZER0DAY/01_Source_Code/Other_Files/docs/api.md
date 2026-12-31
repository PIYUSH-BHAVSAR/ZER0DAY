# Milestone 4 Â· API handoff for review

[Running API](../contracts/openapi.json) covers health, identity, web intake, attachments, confirmation and development channel simulators. [Draft API](../contracts/openapi.proposed.json) covers proposed operations for offline review. Examples are synthetic.

## Milestone 6 web intake

Use a Supabase user token, including anonymous sign-in. Send the first message with session_id=null, channel=web and attachments=[]. Save the returned session_id for subsequent turns. GET returns 404 for another citizen or channel. See [IVR, WhatsApp and private uploads](citizen-channels.md) for simulated callbacks and staged evidence. Consumer review is pending.

Keep the entire original request when retrying with the same message_id. An accepted repeat returns the current draft and does not rerun the model. Changing content under an existing ID returns 409. When a concurrent edit invalidates an in-flight turn, fetch the current draft and retry the unaccepted turn if it still applies. A provider failure returns 503 without saving the turn. Clients should keep unsent text available for retry.

The server asks one question in Marathi, Hindi or English. Review requires description, locality, taluka, urgency and a category from the active policy. After explicit approval submit the current revision and schema_version to the confirmation route. A replay returns the existing reference and omits the tracking secret.

## First integration walkthrough

Use files under [fixtures](../contracts/fixtures) only in explicitly labeled development mode. Each file is the raw JSON body. Examples with a suffix after the model name exercise alternate states. Page files contain items, total, page and page_size. Times are UTC and the UI displays IST. Values such as category suggestions, missing fields and available actions come from the server.

| Step | Request | Expected example or behavior |
|---|---|---|
| Arjan starts a guest conversation | POST /api/intake/messages with citizen/Message.json | citizen/SessionView.incomplete.json asks for the missing taluka. Identity comes from the verified session. |
| Supply the answer | Same path with citizen/Message.followup.json | citizen/SessionView.json shows revision 2. Changing a fact invalidates review. Optional updates use the existing /api/auth/contact API. |
| Review and submit | POST /api/intake/sessions/session-01/confirm with citizen/Confirmation.json | 200 citizen/Receipt.json. Reuse the same client_submission_id on network retry. Never store the optional tracking secret in logs, URLs or analytics. |
| Handle a stale turn | errors/AuthError.STALE_DRAFT.json | GET /api/intake/sessions/session-01 and review before resending the pending message. |
| Check ownership | GET /api/grievances/case-01 | citizen/CaseView.json shows assignment. A reference alone grants no access. Use the same reference for later disputes. |
| Shweta loads board | GET /api/department/work-orders | department/Page_WorkOrder_.json. A separate dependency example is Page_WorkOrder_.blocked.json. Never infer permissions from drag position. |
| Start task | PATCH /api/work-orders/task-01/status with department/Progress.json | department/WorkResult.json returns version 2. On version conflict, refetch before issuing another command. Transfer is an alternative branch. |
| Inspect context | GET /api/incidents/incident-01 | department/Incident.json includes a recommendation and scoped historical evidence. Similarity is distinct from confidence. |
| Later feedback | POST /api/feedback/{token} with citizen/Feedback.json | citizen/FeedbackResult.json illustrates a dispute after reported resolution. The token is scoped and expiring. Redact paths in telemetry. |

## Ownership and access

- **Arjan** reviews channel normalization, attachments, message retries, optional contact, recovery and feedback. Browser messages are web-only. Provider verification and raw webhook payloads stay in the channel adapters. See [channel ports](../backend/app/integrations/ports/channels.py).
- **Shweta** reviews page types, dependency states, review actions, policy preview/apply, metrics and the transport error envelope. Null metrics mean unavailable. Admin and super-admin examples are independent scenarios. Staff case detail uses the scoped incident projection alongside the citizen-safe case. Require a separate reviewer grant for restricted work.
- **Piyush** owns validation, permissions, state transitions, idempotency and outbox persistence. Documented scopes describe requirements for future handlers. The draft enforces structure only. Return 404 for inaccessible private records when revealing existence would leak information.
- Public lists and statistics use separate allowlists. Return only screened labels and safe aggregates. Suppress small groups, sensitive and identity-hidden cases before pagination. Never pass raw complaint text through public labels. The internal mock dispatch operation is unavailable to user tokens.

## Decisions before implementation

Approval is pending from both consumers. Agree on staging uploads and private evidence downloads, channel linking and recovery, provider signatures, token redemption, staff detail visibility, filters, escalation settings and alert lists. Review the proposed 100-item page cap, demo clock limit of 30 days per command and review queue paths. Decide how to return a private tracking secret after a lost registration response without persisting plaintext. The current draft omits the secret on replay. Historical lookup must precede the dynamic grievance path during registration of future routes.

## Reproduction

From backend run `python -m scripts.proposed_api` and `python -m pytest tests/core/test_proposals.py -q` with the project environment. Edit the Pydantic models and route inventory first. Regenerate the offline document and review changed fixtures together. Only promote individual approved endpoints into the running contract when implemented and tested.

## Original contract cross-reference



The live specification covers the locally implemented routes. Generate the baseline with `python -m scripts.openapi` from backend. The following is the original illustrative section 5 proposal. The typed draft above uses a flat locality and taluka and opaque staged attachment IDs. Approve request, response and error schemas, scopes and fixtures with affected owners before business implementation. P is Piyush, A is Arjan and S is Shweta.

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
