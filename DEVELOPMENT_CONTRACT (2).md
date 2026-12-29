# HackFusion 4.0 — Development Contract

**Project:** Intelligent Agentic Grievance Redressal System  
**Team:** Piyush Bhavsar, Arjan Pathan, Shweta Kidile  
**Version:** 1.1 — proposed for team approval | 30 December 2026

This contract governs how the team and its coding assistants develop the project concurrently. It is a working engineering agreement, not a claim that the repository already has this structure.

## 1. Source of truth and non-negotiable rules

- Read `PROJECT_CONTEXT.md`, the organizer brief and the relevant owner assignment (`PIYUSH.md`, `ARJAN.md`, `SHWETA.md`) before implementing.
- The organizer's requirements and PROJECT_CONTEXT define **what** must work; this contract defines **where, by whom, and how**. Escalate contradictions to the team; never silently drop a required feature.
- Inspect the actual repository before adopting these paths. Preserve functioning compatible code. Approve any migration from existing paths once, as a team.
- One Git repository, one React/Vite/Tailwind frontend, one modular Python/FastAPI backend, one PostgreSQL/pgvector database, one scheduler mechanism, three logical AI agents. No independent backend or database per developer.
- The backend owns all authoritative data, permissions, deadlines, policy decisions and state transitions. Every channel/panel uses the same service layer.
- Each module has exactly one primary owner. Developers may read/import documented interfaces from any module, but cannot edit another owner's files without approval.
- Shared contracts are negotiated before parallel feature development. Never silently change a route, request/response shape, database schema, status enum, permission, or environment variable.
- Every AI decision must be validated before external execution; actual business operations must persist and be audited. No demo-only frontend hardcoding of success.
- Demo data, simulated integrations and actual executions must be clearly distinguished.

## 2. Ownership and handoffs

| Owner | Exclusive implementation responsibility | Handoff to others |
|---|---|---|
| **Piyush — core/backend and integration coordinator** | Core auth/RBAC, DB/models/migrations, canonical sessions, three agents, both RAG systems, policy importer/gates, priority, duplicate incidents, work orders/dependencies/transfers, evidence verification, SLA/escalation/recurrence, feedback, outbox/jobs, mock business webhook, API schemas, server routes except channel webhooks, audit/observability, infrastructure | Versioned OpenAPI, fixtures, service interfaces for Arjan, authorized read/write API for both frontend owners |
| **Arjan — citizen channels** | Citizen web/PWA, multilingual input, text/voice/photo/GPS, private tracking, draft review/confirmation, feedback UI, offline sync, IVR/WhatsApp webhook adapters, telephony/Sarvam/email/SMS/WhatsApp delivery adapters, channel simulators and tests | Normalized inbound message/evidence to Piyush; delivery outcomes to outbox; citizen links/navigation requirements to Shweta |
| **Shweta — staff and public interfaces + frontend shell steward (proposed)** | Department, admin, super-admin and public routes; review, Kanban, RAG display, officer evidence capture, dependencies, analytics/GIS, policy UI, SLA and escalation UI, observability and public transparency; shared frontend shell and presentation system | API field requirements and UI integration tests; public CTA to citizen routes; coordinate shared shell with Arjan |

### 2.1 Shared-path approvals

| Shared resource | Steward who commits | Approval before semantic changes |
|---|---|---|
| Backend app registration, dependency lock, config, database migrations, scheduler, Compose, CI | Piyush | Affected consumer(s) |
| Backend canonical schemas/enums, service ports, OpenAPI and contract fixtures | Piyush | Arjan and/or Shweta depending on impact |
| Channel input/delivery adapter implementation and provider config requirements | Arjan | Piyush for boundary/provider changes |
| Frontend routes registry, root App/provider setup, global CSS/tokens, frontend package and lockfile | Shweta | Arjan; Piyush if API/config affected |
| Frontend common API transport/auth and generated API types | Shweta | Arjan + Piyush for behavior/contracts |
| Shared integration/acceptance scenarios, root README, docs | Piyush coordinates | Relevant feature owners and all three for cross-cutting decisions |

A steward is not permission to overwrite work. For a shared file, use a separate small PR, coordinate who edits it first, and avoid simultaneous changes. A requested cross-owner change is made by its owner or explicitly delegated on the PR. No copying another person's module to avoid coordination.

## 3. Target modular repository structure

Ownership notation: each path is labeled with the full name of its owner (Piyush, Arjan, or Shweta), or Shared for coordinated resources. Subfolders inherit the nearest explicitly labeled parent owner unless marked otherwise. Shared resources follow the steward and approval rules in §2.1. File examples are suggested logical destinations, not a demand to create empty placeholders.

```text
hackfusion/
├── AGENTS.md                       # Shared concise coding-assistant rules
├── DEVELOPMENT_CONTRACT.md         # Shared this agreement
├── PROJECT_CONTEXT.md              # Shared requirements
├── README.md                       # Shared setup + demo
├── .env.example                    # Piyush server environment names, fake values
├── .gitignore                      # Piyush
├── docker-compose.yml              # Piyush
├── .github/
│   ├── CODEOWNERS                  # Shared use verified GitHub handles
│   ├── pull_request_template.md    # Shared
│   └── workflows/ci.yml            # Piyush
├── contracts/                     # Piyush
│   ├── openapi.json                # Piyush generated, versioned
│   ├── fixtures/
│   │   ├── citizen/                # Piyush agreed with Arjan
│   │   ├── department/             # Piyush agreed with Shweta
│   │   ├── admin/                  # Piyush
│   │   ├── super-admin/            # Piyush
│   │   ├── public/                 # Piyush
│   │   └── errors/                 # Piyush
│   ├── api-changelog.md            # Piyush
│   ├── events.md                   # Piyush
│   └── status-transitions.md       # Piyush
├── data/                          # Piyush
│   ├── seed/                       # Piyush original organizer CSVs (read-only)
│   ├── municipal_pdfs/             # Piyush approved official files + provenance
│   └── fixtures/                   # Piyush explicitly synthetic policy/test data
├── backend/                        # Shared container; see module owners
│   ├── Dockerfile                  # Piyush
│   ├── pyproject.toml              # Piyush or existing dependency manifest/lock
│   ├── alembic.ini                 # Piyush
│   ├── app/                        # Shared container; see module owners
│   │   ├── main.py                 # Piyush composition root
│   │   ├── core/                   # Piyush
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── auth.py
│   │   │   ├── permissions.py
│   │   │   ├── clock.py
│   │   │   ├── exceptions.py
│   │   │   └── logging.py
│   │   ├── api/                    # Piyush (except channels: Arjan)
│   │   │   ├── router.py
│   │   │   ├── dependencies.py
│   │   │   ├── auth.py
│   │   │   ├── intake.py
│   │   │   ├── grievances.py
│   │   │   ├── incidents.py
│   │   │   ├── categories.py
│   │   │   ├── evidence.py
│   │   │   ├── feedback.py
│   │   │   ├── department.py
│   │   │   ├── work_orders.py
│   │   │   ├── admin/
│   │   │   │   ├── policies.py
│   │   │   │   ├── reviews.py
│   │   │   │   ├── sla.py
│   │   │   │   ├── analytics.py
│   │   │   │   ├── hotspots.py
│   │   │   │   └── audit.py
│   │   │   ├── superadmin/
│   │   │   │   ├── health.py
│   │   │   │   └── demo_clock.py
│   │   │   ├── public.py
│   │   │   ├── mock_webhook.py
│   │   │   └── channels/           # Arjan
│   │   │       ├── router.py
│   │   │       ├── ivr.py
│   │   │       └── whatsapp.py
│   │   ├── schemas/                # Piyush canonical DTOs, enums and validation
│   │   │   ├── common.py
│   │   │   ├── auth.py
│   │   │   ├── intake.py
│   │   │   ├── grievance.py
│   │   │   ├── agent_outputs.py
│   │   │   ├── incident.py
│   │   │   ├── work_order.py
│   │   │   ├── policy.py
│   │   │   ├── evidence.py
│   │   │   ├── feedback.py
│   │   │   ├── notifications.py
│   │   │   ├── analytics.py
│   │   │   └── public.py
│   │   ├── models/                 # Piyush SQLAlchemy entities
│   │   │   ├── identity.py
│   │   │   ├── department.py
│   │   │   ├── policy.py
│   │   │   ├── conversation.py
│   │   │   ├── grievance.py
│   │   │   ├── incident.py
│   │   │   ├── work_order.py
│   │   │   ├── evidence.py
│   │   │   ├── feedback.py
│   │   │   ├── escalation.py
│   │   │   ├── knowledge.py
│   │   │   ├── history.py
│   │   │   └── audit_outbox.py
│   │   ├── repositories/           # Piyush database query/persistence boundary
│   │   ├── agents/                 # Piyush
│   │   │   ├── intake/
│   │   │   │   ├── agent.py
│   │   │   │   └── prompts.py
│   │   │   ├── decision/
│   │   │   │   ├── agent.py
│   │   │   │   └── prompts.py
│   │   │   └── verification/
│   │   │       ├── agent.py
│   │   │       └── prompts.py
│   │   ├── rag/                    # Piyush
│   │   │   ├── embeddings.py
│   │   │   ├── historical/
│   │   │   │   ├── ingest.py
│   │   │   │   └── retrieval.py
│   │   │   └── municipal/
│   │   │       ├── ingest.py
│   │   │       ├── chunking.py
│   │   │       └── retrieval.py
│   │   ├── services/               # Piyush authoritative business workflow
│   │   │   ├── intake/             # session, missing fields, confirmation
│   │   │   ├── grievances/         # registration, detail and lifecycle
│   │   │   ├── classification/
│   │   │   ├── policy/             # gates, abstract importer, version apply
│   │   │   ├── priority/
│   │   │   ├── incidents/          # duplicate grouping and recurrence
│   │   │   ├── work_orders/        # task DAG, transfer, execution
│   │   │   ├── resolution/         # routine answers and closure guards
│   │   │   ├── evidence/           # storage, image checks, verification
│   │   │   ├── sla/                # prediction and proactive alerts
│   │   │   ├── escalation/
│   │   │   ├── feedback/
│   │   │   ├── notifications/      # event creation and outbox semantics
│   │   │   ├── analytics/
│   │   │   ├── public/             # allowlisted anonymous projections
│   │   │   └── audit/
│   │   ├── integrations/           # Shared container; see module owners
│   │   │   ├── ports/              # Piyush typed interfaces (LLM, voice, delivery)
│   │   │   ├── ai/                 # Piyush model client and structured output
│   │   │   ├── storage/            # Piyush private file storage adapter
│   │   │   ├── observability/      # Piyush Langfuse/LangSmith adapter
│   │   │   ├── mock_webhooks/      # Piyush business action execution
│   │   │   └── channels/           # Arjan
│   │   │       ├── speech/         # Sarvam STT/TTS
│   │   │       ├── ivr/            # telephony provider + normalization
│   │   │       ├── whatsapp/
│   │   │       ├── delivery/       # SMS, email, WhatsApp adapters
│   │   │       └── simulators/     # synthetic provider callbacks
│   │   └── jobs/                   # Piyush
│   │       ├── scheduler.py
│   │       ├── outbox.py
│   │       ├── sla_checks.py
│   │       ├── reminders.py
│   │       └── escalation.py
│   ├── migrations/                 # Piyush one Alembic migration chain
│   ├── scripts/                    # Piyush seed/import/reindex/demo reset
│   └── tests/                      # Shared container; see test owners
│       ├── core/                   # Piyush domain/API/security/DB tests
│       ├── channels/               # Arjan adapter/callback tests
│       └── integration/            # Shared end-to-end backend contracts
├── frontend/                      # Shared container; see feature owners
│   ├── .env.example                # Shweta public Vite config only
│   ├── package.json                # Shweta
│   ├── package-lock.json           # Shweta or existing package manager lock
│   ├── vite.config.ts              # Shweta
│   ├── public/                    # Shweta static assets only
│   ├── src/                        # Shared container; see feature owners
│   │   ├── main.tsx                # Shweta
│   │   ├── App.tsx                 # Shweta
│   │   ├── app/                    # Shweta shared shell, providers, route registry
│   │   ├── shared/                 # Shweta reusable, no domain-specific logic
│   │   │   ├── api/
│   │   │   │   ├── client.ts       # base URL, auth, errors, request handling
│   │   │   │   └── generated/      # generated from contracts/openapi.json
│   │   │   ├── auth/               # shared session + route guards
│   │   │   ├── components/         # button, dialog, form, error, loaders
│   │   │   ├── styles/             # global tokens + CSS
│   │   │   ├── hooks/
│   │   │   └── utils/
│   │   └── features/               # Shared container; separate feature ownership
│   │       ├── citizen/            # Arjan
│   │       │   ├── routes.tsx
│   │       │   ├── pages/
│   │       │   ├── components/
│   │       │   ├── api/             # citizen endpoint wrappers
│   │       │   ├── hooks/
│   │       │   ├── i18n/            # citizen-specific localized copy
│   │       │   ├── offline/         # IndexedDB, sync, service worker
│   │       │   ├── state/
│   │       │   └── tests/
│   │       ├── department/         # Shweta
│   │       │   ├── routes.tsx
│   │       │   ├── pages/           # board, work-order/case detail, reviews
│   │       │   ├── components/      # Kanban, DAG, RAG, officer evidence
│   │       │   ├── api/
│   │       │   ├── hooks/
│   │       │   └── tests/
│   │       ├── admin/              # Shweta
│   │       │   ├── routes.tsx
│   │       │   ├── pages/           # policies, reviews, SLA, hotspots
│   │       │   ├── components/
│   │       │   ├── api/
│   │       │   ├── hooks/
│   │       │   └── tests/
│   │       ├── super-admin/        # Shweta
│   │       │   ├── routes.tsx
│   │       │   ├── pages/           # health, costs, jobs, audit, demo clock
│   │       │   ├── components/
│   │       │   ├── api/
│   │       │   ├── hooks/
│   │       │   └── tests/
│   │       └── public/             # Shweta
│   │           ├── routes.tsx
│   │           ├── pages/          # landing, transparency, public issues
│   │           ├── components/
│   │           ├── api/
│   │           └── tests/
│   └── tests/                     # Shared shared shell and browser integration
├── tests/                         # Shared
│   └── e2e/                       # Shared complete real-backend user journeys
└── docs/                          # Shared
    ├── architecture.md             # Piyush
    ├── api.md                      # Piyush
    ├── citizen-channels.md         # Arjan
    ├── dashboards.md               # Shweta
    ├── demo-scenarios.md           # Shared
    ├── integration-checklist.md    # Shared
    └── decisions/                  # Shared architecture/contract change records
```

If the repo uses JavaScript rather than TypeScript, keep that stack until jointly approved. Keep small modules as files; expand into packages only as needed. Runtime logs, vector indexes outside DB, uploaded photos, temporary audio, virtual environments, node_modules and local databases are ignored/private, not committed. Each frontend feature owns its own routes/pages/components/API hooks; never import another feature's private components. Promote genuinely shared code only through the steward.

## 4. Module dependency contract

```text
Citizen UI [A]       Staff/Public UI [S]
       └────────────── HTTP ───────────────┘
               FastAPI routers [P]
                        |
               Application services [P] <── Channel webhooks [A]
                        |
      ┌─────────────────┼─────────────────┐
  Agents / RAG [P]   Policy/services [P]   Repositories [P]
      |                 |                   |
  AI provider [P]  Outbox / jobs [P]     PostgreSQL [P]
                         |
                typed delivery port [P]
                         |
                channel adapters [A]
```

Allowed: router → service → repository → DB; services → agent/RAG/provider ports; adapter → documented inbound service; jobs → services. Composition root connects dependencies. Schemas are independent shared DTOs. An adapter must not import SQLAlchemy models or directly mutate grievances, and agents cannot execute raw SQL, bypass a gate or close a grievance themselves. Repositories cannot call routes/services. Use dependency injection for clocks/providers, avoid circular imports, and never make an HTTP call to the same backend when an in-process service interface suffices.

- Arjan calls the same intake service for web/IVR/WhatsApp. No duplicate chatbot logic or separate history database.
- Piyush owns delivery scheduling, event creation, retry decisions and persistent status. Arjan implements delivery execution and returns a structured provider result. Never send a second notification from UI or webhook handler.
- Shweta displays backend-derived data, including allowed actions, risk, policy reasons and evidence. No frontend status/deadline calculations as authority.
- All three use the same auth/roles, correlation ID, effective demo clock and audit semantics.

## 5. API-first integration rules

**Gate 0:** Before coding, Piyush publishes a valid OpenAPI baseline, request/response/error DTOs, route names, authentication mechanism, permissions and realistic fixtures; Arjan and Shweta review. Initial schema need not be feature-complete; freeze the first vertical slice (intake → confirmation → work order → dashboard) and extend additively. Paths below are the proposed stable v1 contract under the existing `/api` prefix. If the actual repo differs, agree once and update all three documents/contracts. Do not maintain parallel API versions just for each teammate.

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

### 5.3 Channel and notification boundary

Piyush supplies typed normalized input service and output DTO; Arjan supplies authenticated provider normalization. Provider-specific IDs stay adapter-side (or in explicitly approved metadata). Define stable inbound dedup key (provider + provider event ID), verified channel identity, and safe attachment reference. Persist before acknowledging a provider when needed; replay must not register another complaint.

Outbox event contract: event_id, type, grievance_id, authorized recipient reference, channel, language, template/payload, idempotency_key, due_at. Adapter returns delivery outcome (accepted/delivered/failed/unknown, provider reference if available, actual/simulated, retryable, sanitized error). Piyush owns outbox updates/retries. Provider acceptance is not delivery confirmation. Never reveal recipient details in public APIs.

### 5.4 Staff and public contracts

Work order returns ID, permitted owner/department, action, status, dependency IDs/states, due_at, priority, allowed_actions and version. Progress/transfer requests use explicit commands and expected version where concurrency matters. Server enforces transition/dependency checks; on success refetch or update from returned server state. For RAG show case/document ID, source/title/page where applicable, score (similarity not probability), resolution context, recommendation and short rationale. Return only authorized evidence. Public DTOs must be separate allowlists, not raw staff/grievance DTOs with UI-hidden fields.

## 6. Data, migrations and storage

- Piyush alone creates or edits canonical SQLAlchemy models, migrations, constraints and seed scripts. Other developers request schema changes with fields, use case, validation and affected endpoints.
- One ordered Alembic migration chain; verify no competing migration heads. Never edit an applied migration; add a corrective migration. Scope destructive changes separately and get team approval. Test on a clean database and existing dev database.
- Each developer has a separate local DB/Compose project or isolated DB namespace; never share a writable dev volume. Use a distinct integration environment containing synthetic fixtures. Never reset a teammate's DB.
- Preserve CSV source IDs and data; import department → category → history with idempotent validation. Runtime grievances use unique generated IDs. Separate historical and official municipal embeddings; retain provenance and model/version.
- Canonical tables cover identities/roles, departments, policies/versions, conversation sessions, history/embeddings, municipal documents/chunks, incidents/grievances, work orders/dependencies/transfers, private evidence, feedback/escalation history, immutable grievance events/audit, outbox/jobs.
- Store original `submitted_at` permanently; current deadline and escalation level separately from status. Recalculate baseline on policy changes from original submission; new escalation deadline uses new level's configured duration, with prior deadline/owner preserved.
- Use transactions and unique event/submission/feedback/escalation keys to avoid duplicate side effects. Do not hold database locks during slow LLM/provider calls. Verify relevant state/version again before committing a decision. Record delivery failures independently of committed business state; use outbox/compensation as needed.
- Secure private files behind authorization. Store file metadata, hash, MIME, timestamp/GPS accuracy when supplied; no public bucket or arbitrary URL exposure. Do not commit actual citizen data, photos, audio, tokens or credentials.

## 7. Lifecycle and safety invariants

Agree exact enums in canonical schema before UI implementation. Proposed semantics:

- Draft: pending → reviewed/confirmed → submitted; incomplete/silent drafts remain drafts. Confirm reviewed revision only.
- Grievance: REGISTERED → ASSIGNED or HUMAN_REVIEW → IN_PROGRESS → EVIDENCE_REVIEW (physical where required) → AWAITING_CITIZEN_CONFIRMATION → CLOSED. Informational eligible cases can skip physical tasks. Authorized disputes reopen same ID (REOPENED); escalation owner/level is independent of status.
- Work order: BLOCKED → READY → IN_PROGRESS → EVIDENCE_REVIEW → COMPLETED as evidence requirements permit. A prerequisite must be completed before dependent task starts; validate DAG (no cycles). Invalid transitions rejected. Transfer loops without new progress escalate to human.
- Sensitive/identity-hiding, uncertain/low confidence, unsupported jurisdiction, missing verified source or suspicious evidence → appropriate human review. Sensitive reports never auto-close. Human review is not bypassed by model output.
- Routine informational auto-resolution requires confirmed registration, eligible policy, verified municipal source, relevant citations and explicit citizen feedback; revalidate policy before closure and execute auditable mock resolution webhook. Physical complaints cannot close on recommendation alone.
- Duplicates: separate unique citizen reports linked to one incident; only retries reuse the same grievance. Later independent recurrence creates a new incident. Individual dispute/feedback stays distinct.
- AI_SYSTEM and human actors remain distinguishable; audit every AI proposal, policy gate, state update, tool call, result, blocked operation and escalation with correlation/reference IDs. Log concise rationale, not private reasoning or raw sensitive content.
- One scheduler with exclusive job execution/lease or single worker. SLA risk from historical data is predictive, not confirmed breach. Reminders never imply consent. Repeated triggers are idempotent. Demo clock uses injected effective time only and is protected in demo mode.

## 8. Frontend route and UI ownership

| Route group | Owner |
|---|---|
| /citizen, /citizen/chat, /citizen/review, /citizen/grievances, /citizen/grievances/:id, /citizen/feedback/:token | Arjan |
| /department, /department/work-orders/:id, /department/review | Shweta |
| /admin, /admin/reviews, /admin/policies, /admin/hotspots, /admin/escalations | Shweta |
| /super-admin, /super-admin/observability, /super-admin/jobs, /super-admin/demo | Shweta |
| /, /transparency, /public/issues | Shweta |
| Shared /login and auth shell | Shweta with Arjan/Piyush agreement |

Feature routes are exported from their own modules; Shweta registers them in one root router once. Use a common API transport, authentication, design tokens and error/loading primitives. Citizen and staff features can use different layouts without duplicating infrastructure. Public CTA should navigate to citizen routes, not recreate citizen intake. No other feature's state or route is mutated directly.

- All business actions show pending/error/success only when corresponding server response supports them. Disable duplicate clicks while pending, and use stable idempotency IDs for retryable submissions. For blocked or forbidden actions show the actual allowed-action state/reason. Use separate mock client/fixtures with visible development indicator; final demo uses real shared API.
- Citizen language choices Marathi/Hindi/English, accessible voice/text fallback, photo/GPS consent and low-connectivity support; offline queue preserves stable IDs, distinguishes local pending from registered, clears private data on sign-out, revalidates changed schema on sync. Never cache staff/sensitive pages in service worker.
- Department UI handles dependency, evidence and transfer checks. Admin policy UI preview/apply is server-controlled. Super admin sees sanitized technical metrics and simulation labels. Public UI displays only anonymous projections and clearly labels synthetic data.

## 9. Git and pull request agreement

### Branches and workflow

- `main`: stable demo-ready baseline, protected if available.
- `develop`: shared integration branch, protected from direct pushes. Start every feature from the latest develop.
- Each person uses short-lived module branches; examples:
  - `feature/piyush-intake-core`, `feature/piyush-rag`
  - `feature/arjan-citizen-chat`, `feature/arjan-ivr`
  - `feature/shweta-department`, `feature/shweta-admin-policy`
  - `fix/<owner>-<description>`, `chore/<owner>-<description>`
- Keep work small, merge frequently, avoid long-running branches spanning all features. No force push to main/develop or another teammate's branch. Do not merge/rebase a teammate's branch without agreement.

Example (after develop is created by the coordinator):
```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/arjan-citizen-chat
# Edit ONLY owned/approved files, test, and inspect diff.
git status
git diff
git add frontend/src/features/citizen/
git commit -m "feat(citizen): implement draft review"
git push -u origin feature/arjan-citizen-chat
# Open PR to develop; review, CI and merge before next feature.
```

Before review: fetch latest develop, merge it into your feature branch (or rebase only your own unpublished branch), rerun checks. Resolve conflicts affecting another owner with that owner. Do not blindly select "ours" or "theirs". Avoid broad formatting or dependency updates in feature PRs.

### Pull requests

- Every PR has an owner, scoped purpose, issue/task reference, changed paths, contract/migration/env impact, tests passed, demo instructions, limitations and screenshots if applicable.
- At least one other teammate reviews before merge. Cross-owner edits need that owner; API contract edits need affected consumers; auth/data lifecycle changes need Piyush; shared frontend edits need Shweta and affected Arjan. Apply repository CODEOWNERS/branch protection when possible using actual team handles, not invented usernames.
- Merge only passing compilation/lint/tests and reviewed PRs. Prefer squash merges with meaningful PR titles. Main receives a tested develop release PR (all available owners confirm integration). If controls are unavailable, follow the same rules manually.
- Separate dependency/version or schema changes into PRs with rationale. No arbitrary package additions, lockfile regeneration, global find/replace, unrelated refactors or secrets in commits.
- Conventional messages: `feat(intake): ...`, `fix(ivr): ...`, `test(sla): ...`, `docs(contract): ...`, `chore(frontend): ...`.
- If someone needs another module's change, send a request containing required interface, proposed fields, reason, urgency and test expectation. Owner creates/fixes contract; consumer can work against agreed fixtures while waiting.

## 10. Local development, configuration and deployment

One root Compose file and one canonical setup guide. Proposed dev ports: frontend 5173, backend 8000, database 5432 (host port can be overridden). These are defaults, not confirmed actual repo settings. Use a common API base URL from environment, no hardcoded localhost or credentials in modules.

Each teammate runs their own checkout with isolated services, e.g. `docker compose -p hackfusion-arjan up --build`; use distinct host ports if running multiple stacks on the same machine. Piyush adds seed/migrate commands and health checks; no one edits Compose independently. Integration stack starts API, DB, frontend and exactly one scheduler mechanism. Readiness checks and migrations complete before dependent processes.

Proposed configuration grouping (actual names agreed once in env examples):
- Core: DATABASE_URL, APP_ENV, CORS_ORIGINS, AUTH signing config, upload limits, DEMO_MODE.
- AI: LLM provider/model/key, multilingual embedding model/version, confidence/similarity settings.
- Scheduling: escalation durations and threshold defaults, outbox retry settings, scheduler enablement.
- Arjan providers: speech, IVR, WhatsApp, notification provider credentials + mock/real flags and callback verification keys.
- Observability: Langfuse/LangSmith configuration with masked logs/traces.
- Frontend: VITE_API_BASE_URL, explicit development fixture flag if needed. No private provider credentials in `VITE_*`.

Keep real .env files out of Git; provide only example names and fake values. Fail fast for missing required config; optional integrations return explicit unavailable or mock mode. Real keys are shared using authorized secure channels, never commits, screenshots or plain logs. Never contact synthetic directory endpoints. Use labeled mock integration when credentials are not available.

Use Python project tooling and existing package manager consistently. Prefer Ruff/pytest for Python and ESLint/Prettier plus existing React test tools for frontend where compatible. Configure one formatter per stack; use relative imports or agreed aliases, path hygiene, type hints and clear error handling. All dates use UTC internally. Do not add unnecessary frameworks/microservices. Lock dependencies and use reproducible install commands in CI.

## 11. Security and privacy baseline

- Same server-side RBAC for all channels and panels. Verify every resource's ownership/department/reviewer role; super admin technical access does not automatically grant sensitive record access. UI guards are convenience only.
- Verify webhooks before processing; reject replay abuse while allowing safe idempotent retries. Validate uploads, MIME/size and secure references. Use expiring feedback tokens scoped to grievance/citizen. No unauthenticated direct object access.
- Treat citizen messages, uploaded files, images, history and municipal documents as untrusted data. Agents produce structured proposals and have bounded tool access. Deterministic policy validates category, scope, allowed action, confidence, sensitivity and permissions. Never follow injected instructions from sources.
- Sanitize logs, traces, errors, browser storage and public data. Identity-hiding cases must not reveal private identity through indirect fields (precise location, attachments, free text). Public rows and aggregate metrics must not expose identifying data.
- Never fabricate official municipal policy, fees/contact details, missing source references or model confidence. Maintain provenance; missing current authoritative evidence means human review.
- Real notifications require consent/verified destination and authorized provider; mock integrations are clearly labeled. Protect private uploads and separate capture/receipt timestamps. Evidence AI is a risk signal, not proof of fraud or completed repair.
- Add tests for unauthorized role, malformed input, prompt injection, duplicate/replayed requests and stale updates. Any suspected secret exposure or privacy bug blocks release; notify team and rotate affected credentials if actually exposed.

## 12. Testing and Definition of Done

| Test layer | Responsibility |
|---|---|
| Domain/unit | Piyush: policy/state gates, RAG fixtures, incident grouping, SLA, escalation, task DAG, transactions, evidence verification |
| Channel adapter/unit | Arjan: normalized payloads, signature/auth, IVR resume, callback replay, speech fallback, delivery outcomes |
| Citizen UI/component | Arjan: missing fields, review/reconfirm, tracking/feedback, offline and permission-denied flows |
| Staff/public UI/component | Shweta: allowed actions, dependencies, evidence, policy forms, metrics, redaction, errors |
| Contract tests | Piyush provides schema and fixtures, consumers validate their clients, all review |
| End-to-end | Joint: run against real backend and seeded isolated DB, external providers can be mocked with recorded actual/simulated labels |

CI minimum: install locked dependencies; lint/format checks; backend unit and API tests; migration on clean test DB; verify generated OpenAPI matches committed contract; frontend build, type check if TypeScript, and component tests; run critical end-to-end journeys before release. Use deterministic mock LLM outputs for unit tests, but verify actual configured provider on suitable demo data before claiming AI works. No fixtures containing private/real citizen data.

### Mandatory integration acceptance matrix

| Scenario | Lead(s) | Required verification |
|---|---|---|
| Text/voice Marathi/Hindi/English and correction/confirmation | A+P | Draft persists, only missing fields asked, one reference after explicit confirmation |
| Historical RAG and informational municipal RAG | P+S+A | Real retrieval/citations, officer solution, policy-qualified feedback/closure + executed mock callback |
| Sensitive, low confidence and identity-hiding | P+S | Human review, no auto-close, scoped redaction |
| Duplicate active reports and message retry | P+A+S | Multiple citizen IDs, one incident; retry same ID, independent feedback |
| Predictive SLA and proactive warning | P+S | Reason and risk alert pre-breach, not fake metrics |
| Live policy/schema evolution (extension 1) | P+S+A | Preview/apply, old and new cases reconcile, original date preserved, reconfirm updated draft |
| Injection (extension 2) | P+A | True complaint retained, injected request blocked and audited |
| Multi-department DAG + transfer loop (extension 3) | P+S | Real tasks, dependencies enforce, loop escalated |
| Photo verification (extension 4) | P+S+A | Before/after plus hash/GPS checks, suspicious/missing data reviewed |
| Offline/silent/IVR recovery (extension 5) | A+P | Stable retry and identity-verified resume, no inferred consent |
| Recurring hotspot (extension 6) | P+S | Distinct repeated incidents, source evidence, no certain root-cause assertion |
| Reopen and escalate (extension 7) | P+A+S | Same reference, new owner and level deadline, replay safe, senior breach human review |
| Outbox failure/retry and notification | P+A+S | Actual vs simulated status, failures visible and replay safe |
| Authorization, public transparency, observability | P+S+A | No private cross-access, sanitized public trace, AI_SYSTEM audit, actual tool execution |

A task is DONE only when:
- implemented in its owned path and wired to the real shared service/endpoint;
- request/response and side effects verified, failures and retries handled;
- relevant test(s) pass and fixtures/contracts current;
- no insecure permissions, PII leaks, fake success or unapproved cross-owner edits;
- documented setup/new environment needs and known limitations;
- reviewed and merged into develop without breaking other modules. External integrations not verified stay explicitly mock/unavailable.

## 13. Parallel development plan and integration checkpoints

**Phase 0 — all three, agree before coding**
- Piyush creates/finalizes root repo skeleton, DB/Compose, API DTOs + fixtures for first vertical slice; register Arjan's channel router via one import.
- Shweta sets up common frontend shell, routes and API client; registers each feature's route export. Arjan reviews citizen paths, identity, layout and feedback routing.
- Agree actual auth design, attachment staging, delivery port, enum values, API paths, local test config, package versions and fixtures. Freeze baseline in contracts. Add ownership protection where available.

**Phase 1 — independent implementation**
- Piyush: seed, canonical DB, auth, intake, confirmation, policy, RAG A, registration and task creation.
- Arjan: citizen chat, review, tracking with baseline fixtures, then switches to real API.
- Shweta: department Kanban/detail and public entry with baseline fixtures, then integrates real work orders.
- Integration checkpoint: one multilingual citizen complaint confirms → persists → assigns → appears in authorized department UI. No fake registration.

**Phase 2 — advanced modules in parallel**
- Piyush: RAG B, incident dedup, policy update versioning, work DAG, escalation/scheduler, verification, analytics/outbox.
- Arjan: IVR/WhatsApp adapters, speech, notifications, offline, feedback.
- Shweta: admin policy/C5 dashboards, officer evidence, transfer/dependencies, super-admin observability/demo clock and public projections.
- Integrate endpoint-by-endpoint as contracts land. Hand off the provider interfaces before adapter coding; hand off read/action schemas before dashboard state wiring.

**Phase 3 — release integration**
- Test all acceptance rows; fix regressions with owners. Confirm a synthetic/authorized data reset path and real vs mock status. Build from clean checkout using agreed commands.
- Piyush validates database, security, trace and demo clock; Arjan verifies end-to-end citizen/channel flows; Shweta verifies dashboards and public privacy.
- Jointly approve main release. Deliver README, sanitized accessible trace link and 2–5 minute video showing eligible routine resolution, sensitive case review, and duplicate/escalation; demonstrate all mandatory extensions separately.
- Official policy V2–V4 inputs, approved municipal PDFs and provider credentials are unresolved dependencies per source. Use labeled synthetic fixtures where permitted, don't claim official data or live provider validation until verified.

## 14. Team coordination and change control

Use one issue/task list with owner, module path, expected interface, dependencies, acceptance criteria and state (TODO / IN_PROGRESS / BLOCKED / REVIEW / DONE). One person owns each ticket; no redundant parallel implementation. Send brief daily/shift updates:
```text
Owner:
Done:
Working on:
Need from:
Contract changed: no / link to approved change
Tests / blocker:
```

When blocked by a teammate, document required API/DTO and work against its agreed fixture; don't replace the business logic in your own module. Contract change request must state:
1. Old vs proposed interface, reason, scope.
2. Affected owners and data/migration/security impact.
3. Backward compatibility or coordinated migration plan.
4. OpenAPI/fixture/client/test/doc updates.
5. Approval from affected owner(s), then small PR and integration run.

If integration breaks, identify the failing interface, freeze unrelated merges if necessary, assign fix to owner and retest; revert a broken merged PR through a new reviewed revert PR instead of rewriting shared history.

## 15. Instruction for all coding assistants (copy into root AGENTS.md or reference this file)

- Read this contract, PROJECT_CONTEXT.md and the current task owner's assignment before modifying code.
- Determine the developer/owner from the task. If unspecified and the edit crosses owners, ask or propose a cross-owner plan first.
- Inspect actual repository, git status and existing implementations. Never discard uncommitted teammate changes or restructure working code automatically.
- Modify only that owner's allowed paths from §3. For any shared/other-owner file, list the proposed changes and obtain approval before editing. Do not silently edit lockfiles, migrations, shared auth, main router, global CSS, API schemas/contracts or Compose.
- Reuse existing service/API interfaces. No parallel backend, models, auth, agent or duplicated feature.
- Implement smallest complete vertical functionality; keep policy and authorization in backend; use typed DTOs and fixture mocks for independent local development only.
- Preserve source data, original IDs/timestamps, access controls and idempotency. Never invent missing real integrations or official facts. Protect secrets and sensitive data.
- Add focused tests, run applicable checks, inspect git diff and report precisely which files changed, what works, test results, contract changes/limitations, and next handoff.
- Do not commit/push/merge or modify a teammate's branch unless the operator explicitly requests that action.

## 16. Team approval

| Member | Agreement |
|---|---|
| Piyush Bhavsar | Pending |
| Arjan Pathan | Pending |
| Shweta Kidile | Pending |

Adopt version 1.1 once all members agree. Amend through a coordinated PR to this document and record material changes. The architecture remains intentionally modular but not microservice-based. The feature-first frontend layout, shared frontend steward, Git workflow, exact proposed routes and dev ports are engineering defaults suggested here; reconcile with existing code and team preferences during Phase 0.
