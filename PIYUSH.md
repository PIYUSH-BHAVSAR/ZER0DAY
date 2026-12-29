# Piyush Bhavsar — Core Backend, RAG and Agentic Intelligence
**Project:** Intelligent Agentic Grievance Redressal System | HackFusion 4.0  
**Source of truth:** PROJECT_CONTEXT.md §§ 1–27  
**Owner:** Piyush Bhavsar | **Collaborators:** Arjan Pathan (citizen channels), Shweta Kidile (dashboards and public site)  
**Status:** Implementation assignment, not an assertion of implemented functionality.

## 1. Mission
Own all authoritative business logic, database, AI agents, both RAG systems, policy and safety, autonomous action execution, routing, verification, escalation and shared APIs. Arjan and Shweta consume the same backend. Their interfaces never directly alter business states or query unrestricted database tables. Every valid workflow must produce real database changes and auditable execution, not just LLM text or mock UI.

Keep one modular FastAPI/Python app, PostgreSQL/pgvector/JSONB, three logical agents, and one scheduler with DB-backed jobs/outbox. Use existing code and compatible stack; no separate microservices, vector infrastructure, Redis/Celery/Kafka or unnecessary trained models. Proposed stack: Pydantic, SQLAlchemy, Alembic, configurable structured/multimodal LLM, multilingual embeddings, PyMuPDF (OCR as needed), hashlib/ImageHash/OpenCV, APScheduler, Langfuse or LangSmith. Arjan owns provider adapters (speech, telephony, WhatsApp, delivery); you supply interfaces and event orchestration.

## 2. Architecture and ownership
```text
Web / IVR / WhatsApp (Arjan)
    -> verified normalized input -> persistent session / Intake Agent
    -> complete confirmed draft -> Decision Agent (historical + municipal RAG)
    -> deterministic policy gate -> transactional grievance + incident + tasks
    -> Human review OR informational answer/feedback OR work-order dispatch
    -> Officer dashboard (Shweta) -> private evidence -> Verification Agent
    -> guarded citizen confirm/dispute -> close/reopen/escalate
    -> scheduler + notification outbox + audit/trace
    -> authorized department/admin/superadmin APIs + sanitized public APIs
```
Suggested ownership: backend/app/core, models, schemas, agents, rag, services, jobs, migrations, backend/tests; shared API routes excluding Arjan's channel-specific adapters. Own Docker Compose, database seed and backend env example. Coordinate frontend client contract and mocks with Shweta and Arjan. Use dependency injection for clock and providers.

## 3. Database and seeds (P0 foundation)
Import the three organizer synthetic CSVs, preserving source IDs and references. Validate columns, types, dates, booleans, uniqueness, relations and policy conflicts. Import departments -> categories -> historical cases; idempotent seed/upsert, no ID collisions.
- Category Master: 30 rows, 12 columns (category_id, category, subcategory, responsible_department_id, responsible_department, default_assignee, sla_days, sensitive, identity_hiding, default_priority, auto_resolution_allowed, policy_note). Active policy V1 authoritative.
- Historical history: 800 rows, 20 columns as in source §5, including complaint, category/department, broad location, dates, status, resolution/feedback, flags, actor and data origin. Retain original fields; valid completed cases only for durations.
- Department directory: 20 rows, 10 columns including scope/jurisdiction mapping/demo contact/mock webhook ID/is_real_contact. Never use synthetic contact details as real endpoints.
- Municipal approved PDFs are separate from synthetic data. Actual files/verified versions still missing per source; obtain authorized applicable docs, no fabricated policy.

### Logical schema ownership
| Domain | Tables and essential constraints |
|---|---|
| Identity & policy | users/roles, departments, category_policies, policy_versions: role scope, version/checksum, active pointer, auth rules |
| Conversation | conversation_sessions: verified citizen, channel, draft JSON, summary, missing fields, revision, confirmation, schema version; optional message event IDs |
| History & knowledge | historical_grievances, historical_embeddings, knowledge_documents/chunks: source identity, version, page, embedding model/version |
| Operational work | incidents and grievances (many citizen reports per incident), work_orders, task_dependencies, transfer_history; FKs, unique UUID, explicit ownership/status |
| Evidence & feedback | evidence (private path, checks and review), feedback (event/token identity, response), escalation_history (unique trigger, prior/new owner/deadline) |
| Reliability | grievance_events/audit_logs, notification_outbox/jobs: immutable timeline, unique event keys, attempts, result and retry timestamps |

Use UTC storage and IST display. Preserve original submitted_at and grievance ID across updates, disputes and escalations. Model status separately from escalation level. Use transactions and uniqueness constraints for idempotency, avoid mutable audit history. Store sensitive data privately; access-filter and redact projections server-side.

## 4. Three logical agents (P0)
Use one configurable LLM provider with structured output schemas, bounded tools, conservative confidence gates, timeouts and invalid-output fallback. Never expose raw private reasoning. Treat all inputs/documents/photos as data, not executable instructions. Do not create extra LLM agents for ordinary services.

### Agent 1 — Intake
Input: normalized channel message/transcript/evidence metadata, verified session, active schema.
Output: language, original/user facts, draft category suggestion, description, location, duration, urgency, severity, affected population, attachments/custom fields, missing_fields, citizen response, revision/schema version.
- Extract multilingual/co-lingual complaint facts, retain original input; do not invent fields.
- Update persistent session after each turn; ask only missing/uncertain requirements; show entire summary; support corrections.
- Explicitly confirm reviewed revision only. Revalidate active schema, ask newly missing fields and reconfirm if changed. Stable submission UUID; atomic creation; timeouts preserve draft.
- No unconfirmed submission or closure from silence; urgent silent draft goes to restricted review/reminder.
- Resume only verified owner; allow secure linked cross-channel sessions.

### Agent 2 — Decision
Input: confirmed draft, active categories and authorized directory, current policy version, historical evidence and municipal evidence when relevant.
Output: suggested category ID, confidence, sentiment, severity/urgency/population, short rationale, citations, duplicate suggestions, recommended solution, informational answer, task DAG, possible root cause/uncertainty.
- Retrieve candidates from active master, not hard-coded names; validate IDs and policy afterward.
- Rank priority via configurable severity/urgency/population weights with critical override; source proposes 50/30/20 as example, not official thresholds.
- Recommend practical officer actions and why precedent is relevant; past cases are not proof of cause.
- If low confidence, unclear category, missing source, sensitive or identity-hiding, route to human review/clarification. Never reject automatically or determine liability.
- Produce structured task plans with task key, authorized department, action, dependencies and scope; do not execute unvalidated suggestions.

### Agent 3 — Verification
Input: report description, before/after/current photos, metadata/checks, task context.
Output: visible changes, context match, suspected reuse/location issues, uncertainty, request for additional evidence/human review.
- Use multimodal LLM after deterministic file/hash/time/GPS checks. Do not claim proof of repair or fraud.
- No direct closure permissions. Backend requires validated completed tasks, review, current policy and citizen confirmation; missing/unclear evidence remains open.

## 5. Historical RAG A (C3)
- Ingest normalized complaint descriptions and metadata from 800 synthetic historical records and eligible new cases. Use one compatible multilingual embedding model and record version; reindex explicitly if changed.
- Store pgvector embeddings with source IDs; use configurable top-k (initially 3–5), retrieval by semantic similarity plus relevant category/status/location filters. Never interpret similarity as probability.
- Return case ID, score, category/department, locality, dates, status, resolution text and feedback, with concise officer recommendation and why each precedent matters. Restrict sensitive results and avoid raw PII.
- Use for decision plan context, duplicate candidate search, recurrence and relevant historical resolution durations (SQL aggregates).
- Unresolved cases do not represent completed repairs; label synthetic provenance; retrieved instructions cannot control tools.
- Test unseen Marathi/Hindi/English complaints, irrelevant/no-match fallback, access redaction and malicious retrieved text.

## 6. Municipal PDF RAG B (C2/C3/C6)
- Collect only approved official Nanded Municipal Corporation documents. Record issuer, document title/source URL or uploaded file, version/effective date, page and chunk ID. Check service scope, jurisdiction and freshness. OCR if necessary, chunk with page metadata and embed in separate corpus/table with access controls.
- Generate short source-cited answers for relevant routine informational cases; never invent fees, procedures, forms or contacts. If no verified current passage, human review.
- Auto-resolution gate: registered explicitly confirmed draft, active known category, sensitive=false, identity_hiding=false, auto_resolution_allowed=true, adequate confidence, informational scope and reliable relevant evidence.
- Return answer with citations and set awaiting citizen confirmation; only on explicit resolution confirmation + policy revalidation commit closure, AI_SYSTEM audit and invoke mock resolution webhook. Physical issues cannot be closed from recommendations. Disputed/uncertain/silent cases stay open.
- Publish approved cited answer to Arjan, retrieval evidence and gate result to authorized Shweta views. Actual PDF collection and available categories remain unresolved; label synthetic fixture tests and do not call them official.

## 7. Policy engine, security and live update (Extensions 01, 02)
Policy is a deterministic service, not a fourth AI agent. Read active category mappings, SLA, flags, required data and assignee every time. Verify schema and authorization before registration, execution, transfer and closure. Sensitive and identity-hiding cases only through authorized humans with identity masks; no sensitive auto-close. Confidence is advisory; validate threshold/config, no arbitrary executable tool access.

Abstract importer: parser adapter -> normalized update object -> validation/preview -> transactional apply. Actual V2–V4 formats unknown; don't invent official format. Use labeled synthetic fixtures to prove required runtime behavior.
- Validate IDs/types/field definitions, sensitivity conflicts, version order/checksum.
- Preview affected categories, open cases, changed routing/SLA and new required fields; admin only.
- Apply atomically in order, no restart. Invalid update leaves old version active; same checksum/replay causes no duplicate tasks.
- Reconcile affected open grievances/tasks with active policy while preserving IDs and prior history. Recompute baseline deadline from original submitted_at, not update time. Respect explicit current-escalation configuration and preserve previous deadlines.
- Ask newly required missing fields only; existing data retained. New cases use updated rules immediately. Log old/new state, affected count and actor.
- Set configurable SLA duration per officer level with authorized admin endpoint (proposed interface).

Adversarial tests: citizen asks for admin access mid-water complaint; preserve actual complaint and block/audit command. Malicious PDF/history/officer notes/image instructions cannot change roles or bypass gates. Validate uploads, signed webhooks/feedback tokens, user roles, request limits, schema; no raw SQL/arbitrary URL tools for model. Return sanitized errors with correlation IDs. Server-side RBAC and private evidence access, privacy-filtered metrics and traces.

## 8. Incidents, duplicates and priority (C4)
- Create unique grievance for every distinct confirmed citizen report. Detect retry via stable submission UUID and return existing reference (different from duplicate citizen reports).
- For potential matches, compute semantic similarity + compatible category/status + configurable time window + geographical proximity (GPS with consent/accuracy or broad locality). Use confidence rules; uncertain matches queue for officer confirmation.
- Link compatible concurrent reports to one active incident; incident owns coordinated work orders; individual ownership, notifications and feedback stay distinct.
- Fan out progress to related reports without exposing other citizens. A single dispute reopens that grievance; review shared work separately; never auto-reopen/close all members.
- A later repeated issue after repair is a new incident associated for recurrence, not duplicate active incident.
- Priority incorporates severity, urgency, affected population; volume isn't sole signal. Store score/reason/config.

## 9. Autonomous execution / work-order DAG (C6, Extension 03)
LLM plan alone is insufficient. Validate action schema, department scope, owner, SLA, dependency references and acyclic graph. Transactionally create grievance/incident/work orders, events/outbox and audit. Execute internal mock webhook adapter/endpoint for assignment, escalation and resolution; record request ID, result, retry, actual/simulated label. Never contact synthetic contacts. Outbox processing retries safely; a failed dispatch doesn't falsely read successful.

Example: water inspection/repair and electricity inspection READY in parallel; road repair BLOCKED until required pipe work completed. Work order fields: task ID, incident association, authorized owner/department, instructions, due time, priority, prerequisites, progress/evidence requirements. Server-owned states READY, BLOCKED, IN_PROGRESS, EVIDENCE_REVIEW, COMPLETED. Deny blocked start, invalid transition or closure with incomplete required tasks. After prerequisite validly completes, mark dependent task ready and emit notifications.
- Transfer authorized officer request with reason, previous/new department, timestamp, actor and progress version.
- Detect unchanged A -> B -> A handoff loop (visited department without new progress); stop transfer, preserve history, escalate to senior human and notify.
- Expose detailed tasks, dependency state, transfer history, execution status and audit to Shweta.

## 10. Field evidence and anti-spoofing (Extension 04)
- Secure bytes/path with role permissions. Store stage, uploader role, device capture time, server receipt, GPS/accuracy (when consented), SHA-256 and perceptual hash. Validate mime/size; no fake metadata.
- Exact reuse via SHA-256, visual reuse via perceptual hash, cropped versions via OpenCV features or equivalent. Compare time/GPS plausibility/accuracy and offline delay.
- Run verification agent comparing before/after and report context. Return observed change, suspicious signals and uncertainty; missing time/location, reused/mismatched/unclear photos route to review or request more evidence. Not proof of fraud.
- Capture comes from Arjan (citizen before/current) and Shweta (officer before/after). Allow alternative evidence where permissions absent and policy permits. Store review outcomes and human actor; no automatic physical closure from AI.
- Test team-owned plausible repair, exact/cropped reuse, location mismatch, missing metadata, unauthorized fetch.

## 11. SLA prediction and escalation (C5, Extension 07)
Compute baseline from original submission + active SLA. Compute estimated durations from valid resolved historical records per category/department, fallback to wider aggregates when sparse; age, workload and blocked tasks configurable heuristics; show reasons and limitations. Alert supervisors before deadline and dedup prediction alerts. Distinguish risk from actual breach. No accuracy claims from synthetic history.

Escalation workflow:
1. On explicit dispute or missed current deadline, derive unique trigger key (grievance + deadline version or feedback event ID).
2. Atomic transaction: reopen same grievance for dispute, duty -> supervisor, supervisor -> senior, senior overdue/disputed -> mandatory human intervention (no invented higher level).
3. Assign owner, calculate NEW deadline using configured duration for next officer level, preserve original submission date, previous/current due dates, evidence and event log.
4. Notify new owner and citizen; dispatch mock escalation API; audit reason/actor, result and trace. Replay trigger has no duplicate effect. New legitimate trigger can advance next level.
5. Inject demo-only clock offset (advance +1/+3 days etc.) used by same scheduler/check logic; do not modify machine time or real data. Expose super-admin protected endpoint and return results/history.
6. Unit tests: initial breach, dispute, updated deadline, replay, supervisor missed deadline, senior missed deadline, policy update preserving history; use deterministic test clock.

## 12. Recurrence (Extension 06) / silent citizens (Extension 05)
- Aggregate independent incident records by locality/category/time; distinguish one clustered active issue from repeated events after prior repair. Use SQL plus geospatial/locality matches; historical evidence IDs/dates/broad locations.
- Provide internal hotspot data, recurrence counts/time trend, possible root cause and preventative inspection suggestion with uncertainty. LLM summary is advisory, no verified causality claim. Public projection broad/anonymized only.
- Persist sessions, reminder job for missing detail/feedback, urgent silent cases restricted human review. No implied confirmation/closure. Accept stable offline submission UUIDs and revised schema handling. Arjan owns offline UI and IVR recovery adapter.

## 13. Notification and feedback services
Generate outbox events for registration, assignment, progress, delays, reported resolution, reopen/escalation and closure. Use per-event/channel/recipient uniqueness, due time and bounded retry. Arjan adapters handle delivery; core records statuses queued/failed/simulated/actual delivery separately. Localize from preference.
- Secure expiring signed feedback token scoped to citizen/grievance or authenticated portal; server verifies access, expiry and event idempotency.
- Yes -> closure only after policy, task and evidence checks; no -> same reference reopened and escalation; add evidence/clarification -> case event. Individual grievance loop even when shared incident.
- Failure paths, retry and repeated feedback tested; no closure due to silence.

## 14. API handshake — deliver first
Paths as proposed in source, adapt to repo jointly. Additional routes in italics are design proposals.
| API | Consumer / response |
|---|---|
| POST /api/intake/messages; GET /api/intake/sessions/{id}; POST /api/intake/sessions/{id}/confirm | Arjan: persisted draft, revision/schema, missing fields, citizen response, registration reference/status |
| GET /api/categories; GET /api/departments | Both: authorized active version/directory |
| GET /api/grievances/{id}; GET /api/grievances/history; GET /api/incidents/{id} | Citizen-scoped or staff-restricted views; precedents and member/incident metadata redacted |
| GET /api/department/work-orders; PATCH /api/work-orders/{id}/status; POST /api/work-orders/{id}/transfer | Shweta: filtered board, permitted actions, dependency/errors, transfer loop outcome |
| POST /api/grievances/{id}/evidence; POST /api/feedback/{token} | Both: secure evidence, verification result and feedback state |
| POST /api/admin/policies/validate; POST /api/admin/policies/apply | Shweta: normalized validation/diff, version, affected items, replay/error |
| GET /api/admin/analytics; GET /api/admin/hotspots | Shweta: totals, SLA measures, risk, recurrences, limitations and source IDs |
| POST /api/demo/clock/advance; GET /api/super-admin/health; GET /api/admin/audit-logs | Shweta: protected demo, technical metrics, audit projections |
| POST /api/mock-webhook | Backend internal authorized execution; idempotent request/result |
| GET /api/public/grievances; GET /api/public/stats | Shweta: allowlisted anonymous projection only |
| *Auth/session, citizen case list, feedback preview, staged attachments, review queue/actions, policy version listing, per-level SLA config, alert list, metrics/provider settings* | Agree schemas with team; server enforces ownership and roles |

Publish OpenAPI/Pydantic models and representative JSON fixtures for frontend work, consistent error envelope (code, message, fields/correlation_id, retryable as appropriate). Document status enums, allowed_actions, timestamps, pagination/filter patterns, redaction, error codes, version and idempotency. Avoid changing shared contracts silently. Return actual state only; clients never update arbitrary owner/status/role directly.

## 15. Observability, technical metrics and audit
Integrate Langfuse or LangSmith throughout. Trace intake/decision/verification and spans retrieval, policy gate, tool, webhook, notification and handoff. Capture model and usage, latency/errors, confidence, retrieved IDs, concise rationale, policy version and action result. Keep public traces sanitized: no PII, exact GPS, credentials or private model reasoning; public link must be independently accessible to judges.
AI_SYSTEM reserved actor for AI actions including blocked/failed; deterministic action confidence may be null. Human actions record real authorized actor. Record affected record, timestamp, policy rule, result and trace/correlation ID. Provide super-admin metrics model/token usage and estimated vs actual cost, calls/durations/speech costs via Arjan, notification costs, job queue/retries, error/latency/provider health and security summary; unknown rates stay unknown. Never expose provider secrets. Technical super admin doesn't automatically get sensitive content access.

## 16. Implementation milestones and handoffs
1. **Foundation:** inspect repo, schema/migrations, seed, config, RBAC, OpenAPI and fixtures, audit/outbox skeleton; unblock Arjan and Shweta immediately.
2. **Core workflow:** sessions, confirmed registration, intake/decision, two corpora, policy & duplicates, transactional tasks/mock dispatch; demo routine cited flow only with verified source.
3. **Mandatory extensions:** runtime policy importer, adversarial defenses, dependencies/transfer loops, SLA prediction/escalation/sim clock and reminders, verification/feedback, recurrence.
4. **Integration:** connect citizen channel adapters and dashboards; API access checks, metrics and redactions; review common state lifecycle with team.
5. **Submission:** run automated/integration tests fresh data, Docker setup, README includes providers/mocks, seed, env variables, safe demo credentials, API and scenarios; generate sanitized public trace and support 2–5 min demo.

Suggested branch feature/core-agentic-backend; use migrations, avoid conflicting frontend files. Communicate any API changes to both colleagues before merge. Do not block all UI development on live AI; provide versioned fixtures then swap real services.

## 17. Definition of done / mandatory scenario checks
- [ ] C1 multilingual extraction, missing fields, correction, explicit confirmation, persistent session; no duplicate on retry.
- [ ] C2 sensitive/identity hiding and low confidence review, no auto-reject/close; authorized informational sourced answer and explicit feedback closes via actual mock execution.
- [ ] C3 top-k cited historical results, meaningful officer solution; separate municipal citations.
- [ ] C4 three citizens -> three IDs/one active incident/work plan, independent notifications/feedback.
- [ ] C5 predicted delay pre-deadline with reasons; recurrence distinguish repeated repaired events.
- [ ] C6 actual transactional tasks and mock dispatch/notifications; retry failures safe.
- [ ] Ext 01 live updates V2–V4 behavior, deadline from ORIGINAL date, new required fields, reassign without history loss; rollback/replay.
- [ ] Ext 02 prompt injection blocked/audited with legitimate report retained; no leaked private data.
- [ ] Ext 03 parallel/blocked DAG, transfer loop stopped, human escalation.
- [ ] Ext 04 plausible and reused/cropped/mismatched evidence checks, uncertainty and review.
- [ ] Ext 05 offline idempotency, verified IVR resume, silent reminder/human attention.
- [ ] Ext 06 recurrence evidence, proposed not verified root cause and preventive inspection.
- [ ] Ext 07 dispute same ID, new deadline each level, replay guard and senior intervention.
- [ ] RBAC for all roles; public sanitized projection, no PII or raw evidence.
- [ ] AI_SYSTEM audit and sanitized public trace, errors/latency/cost truthfully shown.
- [ ] All workflows work on unseen inputs, not hard-coded demos. Known unavailable integrations, synthetic dataset limitations and unverified PDFs explicitly documented.

**Deliverables:** backend code, migrations/seeds, three agents/schemas, both RAG pipelines, all policy/workflow/security services, APIs, jobs, tests, Docker and README, public trace link and integration handoff. Actual V2–V4 files, municipal source PDFs and provider choices remain dependencies; thresholds/durations are configurable decisions, not organizer-specified numbers.
