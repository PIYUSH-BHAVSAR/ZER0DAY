# Shweta Kidile — Department, Admin, Super Admin and Public Transparency
**Project:** Intelligent Agentic Grievance Redressal System | HackFusion 4.0  
**Source of truth:** PROJECT_CONTEXT.md §§ 9–25  
**Owner:** Shweta Kidile | **Collaborators:** Piyush Bhavsar (backend), Arjan Pathan (citizen experience)  
**Status:** Implementation assignment, not completed functionality.

## 1. Mission and scope
Create the operational and governance interfaces that make the agentic system usable and explainable. Deliver four areas: department officer workspace, admin governance dashboard, super admin technical observability dashboard, and public-facing transparency website. The panels must reflect real shared backend state and authorized actions. The public site is not Arjan's private complaint intake/tracking app; link to it.

Use one React/Vite/Tailwind frontend with role-aware routes and shared components; preserve the actual repository stack. Piyush owns backend authorization, data, AI/RAG, analytics computations, evidence checks, actions and state transitions. Arjan owns citizen routes, IVR/WhatsApp, notification provider adapters and private feedback. You own dashboard/public frontend, staff forms, visualization, officer evidence capture, auth-aware UI and API integration. Do not create a second database/backend or simulate successful state changes on the client.

## 2. Architecture, route groups and shared components
Suggested routes (agree with Arjan/Piyush before implementation):
- `/department`, `/department/work-orders/:id`, `/department/review` where authorized.
- `/admin`, `/admin/reviews`, `/admin/policies`, `/admin/hotspots`, `/admin/escalations`.
- `/super-admin`, `/super-admin/observability`, `/super-admin/jobs`, `/super-admin/demo`.
- `/`, `/transparency`, `/public/issues` for public-facing safe content; citizen route links to Arjan.
Proposed files: frontend/src/pages/department, admin, superadmin, public; components/dashboard, shared API client/types/hooks and auth guard (coordinate shared edits).
Reusable components: sidebar/header, role-aware navigation, metrics cards, filters/table with pagination, Kanban, status badges, evidence viewer, dependency list/graph, SLA deadline display, timeline, confirmation/error dialogs, chart/GIS panels and loading/empty/error states.

### Role boundaries
| Role | Access |
|---|---|
| Department officer | Assigned/department-authorized work orders only, permissible transfer/progress/evidence actions |
| Supervisor/senior officer | Authorized escalations/review, scoped by backend |
| Admin | Authorized operational governance, policy upload/version and analytics; sensitive details only explicit reviewer permission |
| Super admin | Technical health, configuration, trace, queues and demo tools; no automatic access to sensitive cases |
| Public visitor | Server-sanitized anonymous public issues and aggregates, never raw record/evidence or private tracking |
Citizen remains separate. Frontend hides/disables inappropriate actions but backend independently enforces authorization. Handle 401/403 correctly. Avoid logging identity, raw complaint or sensitive location in browser. Shared login/auth contracts from Piyush; no secrets client-side.

## 3. Department dashboard (P0)
### 3.1 Operational Kanban
Build department-scoped work board using real GET /api/department/work-orders. Columns READY, BLOCKED, IN_PROGRESS, EVIDENCE_REVIEW, COMPLETED; grievance status (human review, reported resolution etc.) distinct from task status. Include:
- work-order ID, permitted grievance/incident reference, category and broad location, priority, owner, deadline/countdown, age, state, risk indicator and dependency badge.
- filters for assigned officer, priority, status, category, risk and due date; sort due/priority, show empty/loading/retry states.
- card click opens case/task detail. Only allowed transitions may be requested; blocked tasks cannot be started. Drag/drop if used calls backend, rolls back/refetches on failure. Use explicit accessible buttons too.
- actions: start, progress update with note, submit evidence/reported completion, transfer request, human-review action when authorized. Show audit outcome and whether dispatch/notification actually succeeded or is simulated.
- display work orders grouped by incident while individual linked citizen reports retain independent references/feedback.

### 3.2 Detail page — AI reasoning and RAG evidence
Show:
1. Structured complaint summary and user facts vs AI suggestion, language, category/subcategory, priority/severity/urgency/affected-population, confidence, sentiment and concise rationale (not hidden model reasoning).
2. Policy version, active category gate reasons, sensitivity/identity masking, permitted actions and human-review state. Authorized users only; a warning is not a waiver of privacy.
3. Historical RAG evidence cards: top-k case IDs, similarity score (not probability), category/department, broad location, dates, status, previous resolution and feedback where authorized. Distinguish synthetic historical data, unresolved vs resolved. Show why precedent matches and short actionable officer solution from backend.
4. Municipal document answer/citations where relevant: title, page, source/version, informational workflow and limitations; missing evidence leads review, never fabricate sources.
5. LLM-generated task plan and executed work orders: action, department, due date, prerequisites, progress. Visually distinguish proposed plan vs executed dispatch with request/result and retry status.
6. Timeline: submitted, assigned, in progress, evidence, reported resolved, citizen confirm/dispute, reopened/escalated, closure; actor, reason/time, trace IDs where allowed.
7. Incident membership: authorized/redacted individual report references, number of linked reports, shared tasks, separate citizen feedback outcome. No raw other-citizen identity or unauthorized departments' private fields.

### 3.3 Dependencies and transfers (Extension 03)
Visualize pipe repair and electricity inspection as parallel READY tasks, road repair BLOCKED by pipe. Use list if graph would delay functionality. Backend supplies dependencies and allowed actions; show why blocked and when prerequisite completes. Cannot complete entire grievance while mandatory tasks unfinished.
- Transfer form: target authorized department, required reason, submit and show real result.
- History: from/to, actor, progress version, timestamp and reasons; if unchanged A -> B -> A loop blocked, show senior review/escalation alert, do not locally force transfer.
- Provide progress notes/owner as permitted and show assigned/actual dispatch outcomes.

### 3.4 Officer evidence workflow (Extension 04)
Implement secure before/after camera or approved upload with clear permission controls, GPS and accuracy when consented, device timestamp and stage. Show preview, upload progress/validation error, alternative evidence where unavailable. Server stores receipt time and hashes; never invent location/timestamp. Backend verifies file, hash/perceptual/crop, time/location and multimodal comparison. Display authorized before/after side by side with:
- visible repair/change explanation and uncertainty,
- exact/reused/cropped image signals, distance/accuracy or mismatch, missing data,
- verification status, need more evidence or human review,
- authorized review decision and recorded actor.
An AI assessment is advisory, not proof of fraud/repair. Reporting resolution is separate from closing; citizen feedback and policy gate must finish. Use private evidence URLs delivered by server, not public storage.

### 3.5 SLA and escalation (Extensions 05, 07)
Show original submitted date, baseline deadline, current owner/level, current due date and previous deadline history, time remaining/overdue. Separate predicted risk from actual missed SLA. Include risk explanation (historical durations/workload/blocked steps, fallback/uncertainty), urgent silent case queue where permitted, disputes and escalation reasons.
On citizen dispute, display same reference, preserved evidence, reopened state, newly assigned supervisor/senior deadline and trigger history. Senior breach means mandatory human intervention; no invented authority.

## 4. Admin dashboard (P0/P1)
### 4.1 Administrative overview
Backend analytics are source of truth; all metrics must have clear time range, units, denominator and loading/no-data states.
- Total grievances and distinct incidents (different counts), open/pending, resolved/closed, human review, reopened/escalated.
- Department workload, category distribution, valid resolved average duration, SLA compliance and actual overdue vs at-risk count.
- Department comparison table/chart, workload/blocked-task bottlenecks, status trend, supervisor alerts. Avoid misleading synthetic predictive accuracy claims.
- Filters department/category/date/priority and status; show synthetic/demo label. Click through to authorized case list where server permits.
- Review/escalation queues: sensitive, identity-hiding redacted, low confidence, uncertain duplicate, evidence review, urgent silent and missed deadline; show reason and permitted human actions (approve valid routing, request info, correct category or reject proposed action, not automatically reject underlying grievance).
- Clearly distinguish pending human review from successful AI execution.

### 4.2 Live policy/schema management (Extension 01)
Create admin interface for V1 category master and active version:
1. List category/subcategory, responsible department, SLA, default assignee/priority, safety flags, auto-resolution eligibility and dynamic field requirements. Authorized metadata only.
2. Upload/submit update file in flexible format supported by Piyush's abstract importer. V2–V4 format unknown; mock fixtures labeled synthetic.
3. Call validate endpoint; show format/schema errors, reference failures and version/checksum; display preview with old/new values, affected open cases, reassignment/SLA changes and newly required fields.
4. User explicitly applies valid preview via apply endpoint; show pending/success/failure, active version and affected counts. On validation error preserve current display; repeated update should be no-op as backend reports.
5. Show history actor/time, version/change and reconciliation results; original IDs and submitted dates must remain unchanged; show recalculated baseline deadline from original submission and preserved previous deadlines.
6. Provide per-officer-level deadline configuration UI (proposed endpoint, confirm Piyush contract): duty SLA from category, supervisor and senior escalation durations; validate positive configured values server-side, show current and audit changes. Never hard-code official durations.
No manual arbitrary client update of case status/version. UI should support runtime changes without app restart.

### 4.3 Hotspot and recurrence GIS (Extension 06)
Use Leaflet and permitted tiles (fallback accessible table if tiles unavailable). Show broad area/category clusters, independent incident counts and recurrence trends over date range. Drill down to authorized historical grievance IDs, dates, locations and previous repairs; distinguish multiple simultaneous reports of one issue (duplicate incident) from new recurring events after repair.
Display proposed root-cause suggestion, uncertainty and preventive inspection recommendation; label as hypothesis/advisory, not verified cause. Admin determines action through permitted workflow. Public map, if any, uses anonymized broad areas only. Never publish exact private coordinates.

## 5. Super admin dashboard (P1 but mandatory)
Technical operations, not a duplicate admin grievance queue. Build from GET /api/super-admin/health and agreed authorized technical APIs.

### Metrics and observability
| Area | Display |
|---|---|
| Agent operations | Intake/Decision/Verification invocations, provider/model, successful/failed, latency, structured output errors |
| LLM usage | Input/output tokens, estimated or actual cost, rate source/config if known; unknown if not supplied |
| Speech and telephony | Calls/duration, STT/TTS usage, costs when available, provider health and mock/real mode |
| Notification | Queue, actual/simulated delivery, failures/retries, costs or unknown |
| Scheduler/jobs | Pending/running/failed/completed, attempt count, last run, next retry, health |
| Tools and webhooks | Action counts, request/correlation IDs, actual result and failed/blocked reasons |
| Audit | AI_SYSTEM records with affected record as authorized, time, policy/model, concise rationale, retrieved IDs, outcome and trace ID; human actor distinct |
| Security | Blocked actions/injection summary and review counts; no PII or secret payload |
| Configuration | Read status/provider settings as authorized, masked/non-secret only |

Link authorized trace details and sanitized publicly accessible Langfuse/LangSmith trace for judges provided by Piyush. Never show hidden reasoning or raw PII. Distinguish unknown vs zero; estimated vs billed cost; actual vs mock. Do not invent rates or dashboard metrics.

### Demo clock (Extension 07)
Protected demo-only controls (e.g. +1/+3 days; optional configurable step as API allows), show effective demo time separately from real clock. Call POST /api/demo/clock/advance; backend invokes same SLA service. Display prior/new owner, old/new deadline, trigger results and history, including no-op replay and senior intervention. Disable in non-demo mode; no server clock change or mutation of real case fixtures. Show clearly simulated time. For debugging, use backend job retry only if an authorized endpoint exists; do not create unsafe arbitrary execution button.

## 6. Public-facing website / transparency portal (P0)
Build clean accessible responsive public site explaining how to file a complaint (web, IVR, WhatsApp with actual configured contact or visibly demo labels), process/status definitions and public accountability. Call-to-action opens Arjan's citizen app, private tracking and appropriate channels. Do not build separate complaint intake.

Public sections:
- Landing: project/service explanation and file/track actions; illustrative civic prototype, not an official government site.
- Transparency: sanitized issue list with broad non-identifying area/category, permitted status, elapsed/valid resolution duration and department-level aggregates/SLA performance.
- Filters (category, broad area, status, date) backed by sanitized API. Aggregate charts and optional anonymous broad-area map.
- Public explanation of AI-supported workflow/human oversight and demo data scope.
Never include citizen names, contact/IDs, raw descriptions, photographs, precise GPS, case/incident identifiers that enable linking, sensitive or identity-hiding cases, or any re-identifying payload. Backend allowlists fields and suppresses unsafe rows/aggregates; frontend cannot recover hidden fields. Private authorized tracking through Arjan only; no raw public grievance lookup. No fake municipal affiliation or official contacts from synthetic dataset.

## 7. Integration contract and handoff
Routes are source suggestions; agree exact access and extra endpoints with Piyush before finalizing. Request versioned fixtures/OpenAPI first.
| API | UI use |
|---|---|
| GET /api/department/work-orders | Department-scoped Kanban with status, allowed_actions, dependencies |
| PATCH /api/work-orders/{id}/status | Guarded progress / completion |
| POST /api/work-orders/{id}/transfer | Transfer form, result/loop alert |
| GET /api/grievances/{id}; GET /api/incidents/{id}; GET /api/grievances/history | Authorized detail, linked reports, cited evidence |
| POST /api/grievances/{id}/evidence | Officer private evidence upload/review result |
| GET /api/categories; GET /api/departments | Authorized choices, active policy/display |
| POST /api/admin/policies/validate; POST /api/admin/policies/apply | Live validation/diff and apply |
| GET /api/admin/analytics; GET /api/admin/hotspots | KPIs, queue aggregates and recurrence |
| GET /api/admin/audit-logs; GET /api/super-admin/health | Technical/authorized audit and health |
| POST /api/demo/clock/advance | Demo-only escalation trigger |
| GET /api/public/grievances; GET /api/public/stats | Anonymous allowlisted data only |
| Additional proposed endpoints: auth, review actions/queues, policy version/history, SLA config, alerts, evidence secure preview, technical metrics | Confirm before building; request body/error/status contracts from backend |

Request server-provided timestamps (UTC display IST), permissions, current level/deadline, version, risk explanation, score semantics, RAG citations, task dependency list and event results. Do not calculate authoritative deadlines or transitions from client clock. Display overdue/countdown using server or demo effective clock. Error envelope should provide message/code/correlation_id; render actual validation errors and refetch state after action. Pagination/filters from server, not unrestricted full dump. Mock API fixtures allowed for independent UI development only; final integrated demo must show actual backend mutations.

With Arjan agree color/type, shared login UI and route navigation, public CTA and signed feedback routing, shared camera input component if convenient. Officer evidence uses distinct role/stage. Piyush owns notification scheduler; your UI displays delivery outcomes, does not send duplicate citizen messages.

## 8. Suggested phased plan
**Milestone 0 — contracts and layout:** agree shared route/API schemas and permissions; mock fixtures for department, admin, super admin, public. Set reusable components and auth-aware routing.
**Milestone 1 — department:** Kanban, case detail, RAG evidence, real transition, dependency/transfer view; integrate as early as first backend tasks exist.
**Milestone 2 — governance:** admin analytics/queues, policy import preview/apply/history, per-officer deadline configuration and recurrence map.
**Milestone 3 — verification and technical:** officer photo capture/assessment, dispute/escalation timeline, super admin health/audit/traces/demo clock.
**Milestone 4 — public and testing:** sanitized public list/stats/CTA, privacy check, responsive usability and complete integrated demo. Do not prioritize animation over real workflows.

Suggested branch feature/dashboards-public; coordinate shared frontend API/types, routing and auth with Arjan before merge. Provide screenshot/demo checklist, test cases and README section for role-specific demo credentials and navigation (no private secrets).

## 9. Acceptance checklist
- [ ] Department cannot see/access unauthorized cases; identity-hiding displays redacted data; backend still checks.
- [ ] Kanban shows real work-orders; blocked dependency cannot start, prerequisite completion unlocks ready state.
- [ ] Detail view shows confidence, sentiment, priority rationale, category/policy reasons, historical top-k retrieval and concise solution, actual execution result.
- [ ] 3 citizen IDs linked to 1 incident are visible only to authorized staff with separate status/feedback.
- [ ] Multi-department parallel task flow and A -> B -> A unchanged transfer blocked with history/senior alert.
- [ ] Runtime update validates/previews/applies; new rules reflect without restart, original ID/submission date retained, invalid/replayed updates safe.
- [ ] Officer before/after photo, reused/cropped/location mismatch/missing metadata shown with uncertainty and human review.
- [ ] Admin distinguishes proactive SLA warning from actual breach and displays workload reasons, urgent silent queue, review actions.
- [ ] Recurrence map and detail distinguish repeated events from duplicates; possible root cause not presented as fact.
- [ ] Citizen dispute same ID shows new owner/deadline; demo clock supervisor->senior, replay no duplicate, senior breach human intervention.
- [ ] Super admin shows real/estimated/unknown cost and actual/simulated delivery separately, sanitized trace link, AI_SYSTEM actor, failed/blocked tool runs.
- [ ] Public site excludes sensitive/identity hiding records and all re-identifying content; private tracking links to Arjan. Synthetic data labeled.
- [ ] Every action has pending/error/no-data state; no fake success, no client-side arbitrary status edits; mobile/tablet readable.

**Deliverables:** four functional frontend areas, shared dashboard components, evidence capture and GIS views, integrated role-aware API calls, fixture/mock UI only for development, automated/component and end-to-end testing, role demo instructions. Public site is transparency and entry point, not a separate citizen app. Real provider metrics, policy V2–V4 format and official municipal documents depend on backend inputs; keep unavailable states honest.
