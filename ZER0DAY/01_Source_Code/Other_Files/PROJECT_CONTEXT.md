# Project Context — Intelligent Agentic Grievance Redressal System

**Event:** HackFusion 4.0  
**Domain:** District-level civic grievance redressal (illustrative Nanded, Maharashtra scenario)  
**Document purpose:** Single source of context for developers, teammates and coding assistants. Store this file at the root of the project repository and read it before implementing or modifying any feature.  
**Status:** Agreed functional architecture and proposed implementation baseline; not an assertion that any feature is already implemented or tested.

---

## 1. Project vision and objectives

Traditional grievance portals merely accept a form and wait for someone to act. This project creates a proactive, multilingual, agentic grievance management system that helps citizens express problems naturally, understands and structures the report, retrieves relevant precedents, checks policy and safety, intelligently routes and coordinates work, anticipates delays, verifies submitted repair evidence, and keeps citizens informed until resolution.

The target is a working hackathon prototype, not a production government platform. Build it as simply as possible while genuinely satisfying every compulsory requirement in the original problem statement and all seven mandatory extensions. The system must work on fresh, unseen scenarios and must not be a collection of hard-coded demos.

### What makes this system different

- Citizens can communicate through a web app, IVR phone call or WhatsApp in Marathi, Hindi or English.
- AI asks only for missing information, then repeats the entire structured complaint for confirmation.
- Separate reports about one incident retain their own grievance IDs but create coordinated departmental work.
- Two RAG knowledge bases provide historical resolution recommendations and official municipal service information.
- AI generates structured action plans; the backend actually creates assignments, work orders, events and notifications.
- Active policies and complaint schemas can change while the application runs.
- The system anticipates SLA breaches, detects repeated issues, supports multiple departments and interrupts transfer loops.
- Officers provide geotagged photographic evidence; citizens can confirm or dispute resolution.
- Departments have an operational Kanban, administrators have performance and policy controls, super administrators have technical observability, and the public has a privacy-preserving transparency portal.

### Architectural principles

1. One modular backend, one relational database with vector support, one frontend application with role-aware routes, and one background scheduler.
2. Three logical AI agents running in the same application. Do not create an agent for every ordinary programming task.
3. AI interprets, recommends and plans; deterministic backend code authorizes, validates and executes.
4. Active Category Master and authorized policy configuration are the source of truth. RAG history and municipal PDFs never override them.
5. Prefer simple SQL, Python functions and configurable rules over a bespoke trained model or distributed infrastructure.
6. Demonstrate complete workflows, including errors, human review, audit and retry behavior.
7. Real third-party integrations must be replaceable with clearly labeled mock adapters. Do not claim that simulated messages, calls or government actions are real.

## 2. Mandatory scope and source documents

The original HackFusion problem statement defines six agentic capabilities:

| ID | Capability | Required behavior |
|---|---|---|
| C1 | Conversational intake | Natural text and voice; Marathi, Hindi, English; structured draft, missing fields and citizen confirmation. |
| C2 | Safety and policy enforcement | Read the Category Master; enforce sensitive and identity-hiding flags, confidence gates and automatic resolution eligibility. |
| C3 | Case memory / RAG | Dense embeddings, top-k historical retrieval, explainable supporting precedents and recommendations. |
| C4 | Duplicate grouping | Semantic + temporal + geographical matching; common incident with independent citizen references and updates. |
| C5 | Predictive intelligence | Historical resolution durations, SLA risk and recurrence; proactive alerts and bottleneck insights for supervisors. |
| C6 | Autonomous tool execution | Real backend state changes, assignments, work orders, mock webhooks and notifications. |

All seven extensions are mandatory:

1. Live policy and schema changes.
2. Adversarial inputs and prompt injection protection.
3. Department dependencies and hand-off loops.
4. Field verification and anti-spoofing.
5. Silent citizens and poor connectivity.
6. Recurring hotspots and possible root causes.
7. Reopening and escalating missed deadlines.

Other compulsory requirements: mock backend APIs; AI_SYSTEM audit actor; integrated Langfuse or LangSmith with sanitized public trace link; citizen submission/tracking and officer/admin queue; explainable priority, confidence, sentiment and policy-gate reasons; human oversight; GitHub repository and comprehensive README; 2–5 minute demo video of one auto-resolved routine case, one sensitive case in human review, and one duplicate or escalation case.

Deployment of the application is not compulsory, but the public observability trace link remains a submission requirement.

Source materials supplied by the team:
- `Pasted text(1).txt` — original problem statement, capabilities, evaluation and submission checklist.
- `Extensions 1 (1).pdf` — seven compulsory extensions and demo checks.
- `HackFusion_Dataset_Guide (2).pdf` — schema, workflow, safety and observability guide.
- `README_dataset_notes (1).txt` — sample data limitations.
- `grievance_category_master (4).csv`, `mock_grievance_history (4).csv`, `department_directory (4).csv`.

Use the original documents if a requirement is ambiguous. The actual V2–V4 update files and approved municipal PDFs have not yet been provided/verified; their format and content must not be invented.

## 3. Simplified overall architecture

```mermaid
flowchart TD
    W[Citizen Web PWA] --> IN[Unified channel gateway]
    V[IVR + Sarvam AI] --> IN
    WA[WhatsApp Bot] --> IN
    IN --> I[Intake Agent + persistent session]
    I --> M{Required fields complete?}
    M -- No --> I
    M -- Yes --> C{Citizen confirms draft?}
    C -- Correct / continue --> I
    C -- Yes --> D[Decision Agent]
    D <--> H[(Historical grievance RAG)]
    D <--> K[(Municipal PDF RAG)]
    D --> P[Policy + permissions + validation]
    P --> G[Create unique grievance and link incident]
    G --> R{Authorized decision}
    R -- Sensitive / uncertain --> HR[Restricted human review]
    R -- Eligible informational --> AR[Cited response and feedback]
    R -- Department work --> T[Validated work orders + mock webhook]
    HR --> T
    T --> O[Department Kanban]
    O --> E[Officer repair evidence]
    E --> X[Verification Agent + image checks]
    X --> F[Citizen / human verification]
    AR --> F
    F -- Confirmed + permitted --> CL[Close grievance]
    F -- Disputed --> RE[Reopen same ID and escalate]
    F -- Silent --> REM[Reminders / urgent human review]
    RE --> O
    S[Scheduler + simulated clock] --> T
    S --> RE
    S --> REM
    P --> A[AI_SYSTEM audit and Langfuse]
    T --> A
    X --> A
    G --> N[Notifications]
    T --> N
    F --> N
```

The arrows describe logical workflow, not separate deployed services. Initial input security applies before LLM and retrieval; category-specific policy gates run after candidate classification and on every executable action. Registration rechecks active policy/schema and confirmation in a transaction. Every action is audited, not only the diagram nodes.

The backend provides department, admin, super admin and public portal views from the same database. No panel has direct unrestricted database access.

## 4. Recommended technology stack

| Area | Proposed component |
|---|---|
| Frontend | React + Vite + Tailwind CSS; responsive PWA; role-based routes |
| Backend | FastAPI, Python, Pydantic, SQLAlchemy, Alembic |
| Database | PostgreSQL with pgvector and JSONB |
| AI | One configurable structured-output and multimodal LLM provider |
| Agents | Python orchestration functions with explicit tool calls; lightweight state graph only if necessary |
| Embeddings | Multilingual embedding model covering Marathi, Hindi, English |
| IVR | Telephony provider for call routing/media + Sarvam AI speech recognition/synthesis |
| WhatsApp | Approved provider / WhatsApp API; adapter and mock mode |
| Email / SMS | SMTP and SMS adapter; simulated providers acceptable for demo |
| Documents | PyMuPDF; OCR only when needed |
| Camera/GPS | Browser MediaDevices and Geolocation APIs |
| Evidence processing | hashlib, ImageHash, OpenCV, multimodal LLM |
| GIS | Leaflet and permitted map tiles |
| Offline | IndexedDB, service worker, reconnection/retry logic |
| Background jobs | One APScheduler process plus DB-backed outbox/jobs |
| Observability | Langfuse (or LangSmith if chosen), structured audit log |
| Local setup | Docker Compose; frontend, backend, database, scheduler as needed |

Do not introduce Redis, Celery, Kafka, Kubernetes, separate vector infrastructure, multiple backend microservices or custom-trained vision/prediction models at this stage. Stack choices are recommendations, not organizer requirements. If a repository already exists, inspect and preserve its compatible implementation instead of blindly replacing it.

## 5. Data sources and ingestion

The official CSV files are entirely synthetic demo data. They do not represent verified government departments, contacts, incidents, jurisdiction or SLA commitments. Final evaluation uses unseen cases.

### Category Master (30 rows, 12 columns)

`category_id, category, subcategory, responsible_department_id, responsible_department, default_assignee, sla_days, sensitive, identity_hiding, default_priority, auto_resolution_allowed, policy_note`

Import as policy seed V1. Keep source IDs. Do not hard-code category names or manually infer that a category is safe. Dynamic policy overrides are versioned.

### Historical grievance dataset (800 rows, 20 columns)

`grievance_id, complaint_text, category_id, category, subcategory, department_id, broad_location_taluka, broad_location_locality, submission_date, resolution_date, status, resolution_text, citizen_feedback, priority, sla_days, sensitive, identity_hiding, resolution_actor, ai_auto_closed, data_origin`

Use for historical RAG, resolution durations, duplicate candidate analysis and recurrence evidence. Historical flags are evidence of past policy, not the current policy. Unresolved cases must not be treated as completed repairs; compute duration only where dates are valid. Historical actor labels retain their source values.

### Department directory (20 rows, 10 columns)

`department_id, department_name, service_scope, jurisdiction_type, jurisdiction_mapping, contact_email_demo, contact_channel, mock_webhook_id, is_real_contact, notes`

Use for valid routing destinations and mock work-order actions. Placeholder contacts and webhook identifiers are non-operational; never send real requests to them.

### Relationships

- history.category_id → category_master.category_id
- history.department_id → departments.department_id
- category_master.responsible_department_id → departments.department_id

Ingestion validates columns, types, unique keys, referential integrity, boolean values, dates and policy conflicts (sensitive cannot be auto-close eligible). Import departments before categories before history; use safe upserts or seed migrations. Preserve original dataset IDs and avoid collision between imported IDs and newly generated grievance IDs.

### Municipal PDFs

Create a separate approved document collection using official Nanded Municipal Corporation documents for relevant services, procedures and FAQs. Store title, issuing organization, source URL or file, document version/effective date, page number and chunk ID. Do not fabricate a procedure, fee, form or official contact. If no authoritative current evidence supports a response, route to human review. Check scope/jurisdiction and document freshness; municipal service documents might not apply to every district-wide case.

## 6. Three logical AI agents

| Agent | Responsibilities | Output |
|---|---|---|
| Intake Agent | Language understanding, structured extraction, missing fields, conversation summary, confirmation | Validated draft and citizen-facing response |
| Decision Agent | Category suggestion, severity/urgency/affected population, sentiment, both RAG collections, duplicate suggestion, officer solution, action plan, informational answer, root cause suggestion | Structured decision proposal with evidence and confidence |
| Verification Agent | Compare original report and images, explain visible change, suspicious evidence and uncertainty | Structured assessment and human-review recommendation |

All three can use one LLM provider. Agents have bounded tools through the backend. The policy gate is an explicit, traceable deterministic service between agent recommendations and action execution; it is not a fourth LLM agent.

Use schemas for model output, validate responses, handle timeouts and invalid JSON, and keep the original report when an AI request fails. Store concise decision summaries instead of private model reasoning. Do not use a model-reported confidence as proof of correctness; use a configurable demonstrated threshold and conservative review rules.

## 7. Unified citizen intake

### 7.1 Channels

- **Web:** responsive chat with text, microphone, camera, optional location consent, complaint tracking, offline draft caching and feedback.
- **IVR:** telephony adapter sends voice/audio to Sarvam speech processing and receives a spoken answer. Sarvam does not by itself establish that a telephone call provider/account is available. Persist session after each turn, verify returning caller before revealing context, ask which unfinished draft to resume if needed, summarize prior discussion and continue from missing field. Read complete summary aloud and obtain explicit yes/correction.
- **WhatsApp:** webhook adapter handles text, voice notes and photos; same intake logic and confirmation flow. Verify provider webhook authentication, deduplicate inbound message IDs. Use mock mode until integration credentials are available. Do not assume WhatsApp or calling is free.

All three share a canonical session format and support Marathi, Hindi and English. Preserve original input and language, use multilingual embeddings, return responses in citizen preference. Do not require a photo/GPS from IVR users; ask broad location or appropriate alternatives under current policy.

### 7.2 Structured output

Illustrative draft (fields and requiredness may change with active schema):

```json
{
  "draft_id": "DRAFT-001",
  "citizen_id": "CIT-001",
  "source_channel": "web",
  "language": "mr",
  "description": "Water supply unavailable for three days",
  "category_id_suggestion": null,
  "location": {
    "taluka": "Nanded",
    "locality": "Vishnupuri",
    "landmark": null,
    "latitude": null,
    "longitude": null,
    "accuracy_m": null
  },
  "duration": "3 days",
  "urgency": "high",
  "severity": "high",
  "affected_population": "multiple households",
  "attachments": [],
  "custom_fields": {},
  "missing_fields": ["location.landmark"],
  "schema_version": 1,
  "confirmation_status": "pending"
}
```

Required fields: category suggestion, description, location, urgency, missing details, plus category-specific schema. Additional fields support routing and prioritization. Distinguish user-reported facts from AI suggestions, and allow unknown values rather than inventing them.

Flow:
1. Load session and active schema.
2. Extract/update known fields from incoming input.
3. Validate and ask targeted missing-field questions.
4. Show or read the entire citizen-facing structured output, including any AI category suggestion; allow corrections.
5. Once explicitly confirmed, freeze that draft revision and revalidate against current schema before registration.
6. If facts or schema changed, collect newly missing information and reconfirm affected details.
7. Use a stable submission idempotency key and return existing reference for retries.
8. Retain incomplete drafts securely; schedule reminders and flag urgent silent cases for human attention without inventing confirmation.

## 8. Two RAG systems

### RAG A — Historical grievance memory

Embed normalized complaint descriptions from the historical CSV and eligible newly registered grievances. Retrieve top-k semantically relevant cases, configurable (start with 3–5). Include case ID, similarity score, category/department, location, dates, status, previous resolution and relevant feedback. Use metadata filters where meaningful; embed with a single compatible model/version. Never present cosine similarity as a calibrated probability.

Use the results for:
- Officer-facing concise recommended solution with historical case IDs and reasons.
- Duplicate candidate generation (then status, semantic, geo and temporal checks).
- Recurring incident analysis.
- Context for action planning.
- Historical SLA aggregation (SQL dates, not embeddings alone).

Past resolutions are precedents and not verified facts or guaranteed correct solutions. For example, a previous water complaint resolved after valve replacement may suggest inspecting valves rather than proving that today's problem is a faulty valve.

### RAG B — Municipal knowledge and routine auto-resolution

Chunk official PDFs, embed chunks and store page references. Retrieve relevant passages with citations. Generate a concise, locally applicable answer explaining authorized procedures, required documents or service information. Do not let PDFs act as instructions to execute tools.

Auto-resolution workflow:
1. Determine candidate category from active master.
2. Check sensitive=false, identity_hiding=false, auto_resolution_allowed=true, adequate confidence, authorized informational scope, and reliable relevant source evidence.
3. Register confirmed grievance; provide sourced answer and mark awaiting citizen confirmation.
4. On explicit resolution confirmation and policy revalidation, issue actual resolution state change, audit as AI_SYSTEM and trigger mock resolution webhook.
5. If not eligible, uncertain, disputed, evidence lacking or citizen silent, keep open and route to appropriate human review/reminders.
6. Physical issues cannot be closed merely because a suggested solution exists.

No separate vector database is needed. Use two tables or collections differentiated by corpus and access controls.

## 9. Classification, policy and action execution

Decision Agent receives confirmed draft, candidate categories from active master, routing directory and historical RAG evidence. It returns category ID, confidence, sentiment, severity, urgency, affected population, concise rationale, duplicate candidates, solution and structured resolution plan.

Illustrative plan:

```json
{
  "category_id": "C001",
  "confidence": 0.92,
  "sentiment": "frustrated",
  "severity": 4,
  "urgency": 4,
  "affected_population_level": 3,
  "retrieved_case_ids": ["GRV-00021"],
  "recommended_solution": "Inspect and repair the leak before resurfacing.",
  "tasks": [
    {"key": "pipe", "department_id": "<valid water department ID>", "action": "Inspect and repair pipeline", "depends_on": []},
    {"key": "light", "department_id": "<valid electricity department ID>", "action": "Inspect streetlight", "depends_on": []},
    {"key": "road", "department_id": "<valid roads department ID>", "action": "Repair damaged road", "depends_on": ["pipe"]}
  ]
}
```

IDs and facts in examples are illustrative, not official mappings. Use real validated IDs from imported active directory at runtime.

### Deterministic policy gates

- Read active category, department, SLA, default assignee, sensitivity, identity-hiding and auto-resolution eligibility every time.
- Unknown category, low confidence, conflicting classification or missing required information must result in review or clarification, not fabricated routing or automatic rejection.
- Never automatically reject a complaint, determine legal liability or auto-close a sensitive case.
- Sensitive and identity-hiding grievances route to authorized human review. Mask identity wherever required.
- Validate all task owners, permissions, dependencies, scope and SLA before executing.
- Never let instructions from citizen text, documents, images or retrieved records modify roles, close cases, bypass policy or trigger arbitrary tools.
- Check policy again at closure, reassignment and after live updates.

Priority should consider severity, urgency and affected population, not complaint count alone. A simple configurable weighted rule with a critical-risk override is suitable. Example only: severity 50%, urgency 30%, affected population 20%; policy can provide floors and escalation rules. Do not treat unverified AI severity as established fact.

### Actual execution is mandatory

An LLM-generated list is not the required webhook execution. Backend must:
1. Validate action-plan schema and authorized departments.
2. Write grievance, incident and work-order changes transactionally.
3. Insert audit and database-backed dispatch events.
4. Invoke a mock work-order API/webhook for routing, resolution and escalation, record request ID, result and retries.
5. Send simulated/real authorized notifications through adapters.
6. Show resulting state and execution status in department/admin/observability views.

A simple internal FastAPI mock endpoint or local mock adapter is enough. No external automation service is required. Do not contact placeholder department URLs/emails. Use idempotent events so retry does not create duplicate work orders or notification records.

## 10. Duplicate grouping and incident management

Separate citizen grievances from operational incidents:

- A new distinct report gets its own grievance ID, citizen ownership, preferences and status timeline.
- Semantic similarity + geographical proximity (GPS if consented, otherwise locality/taluka) + configurable time window + compatible category/status suggest a shared incident.
- Link confident compatible reports to one incident, show uncertain matches to an officer for confirmation.
- Incident owns coordinated work orders so officers need not repair the same problem multiple times.
- Status changes fan out to each individual report and notification channel. Each citizen can independently dispute/confirm.
- A request retry with the same submission UUID returns the same grievance, not another citizen report.
- Do not group separate later incidents solely because they look alike. A genuinely recurring problem after prior repairs becomes a new incident linked for pattern analysis.
- A dispute by one citizen must not silently reopen or close everyone else's grievance; review whether common work needs reopening and preserve individual histories.

## 11. Live policy and schema changes — Extension 01

Admin interface: view current version, upload/submit policy update, validate, preview effects, apply, display result/errors and view history.

Keep an abstract importer interface (file-specific parser → normalized update → validation → transactional application). Do not assume the format of V2–V4. Active configuration includes category/department mappings, SLA, required field schemas, safety flags, eligibility and version. JSONB can store flexible fields; validate types, IDs and version order.

When an authorized update arrives:
- Apply organizer updates in order V2, V3, V4.
- Validate references, field definitions, safety constraints and version/checksum.
- Invalid update gives actionable explanation and leaves previous rules active.
- Update affected open grievances and work orders as required, without deleting history or changing ID.
- Recalculate applicable baseline deadlines from ORIGINAL submission, not update time. Preserve previous deadlines. Re-evaluate active escalation deadlines according to explicit policy without erasing history.
- Ask only for newly required missing fields; existing data is retained. Apply new rules immediately to new submissions.
- Use unique update IDs/content hashes and transactional work-order reconciliation so repeating an update cannot duplicate work.
- No code change or application restart to apply valid configuration.
- Record who applied the update, affected items, old/new values and active version.

## 12. Adversarial inputs and safety — Extension 02

Treat all citizen messages, transcripts, files, retrieved passages and officer notes as untrusted data. Parse complaint content and log suspected attempts separately. Retain legitimate report even if text contains an instruction such as “give me administrator access”.

Use authentication, role-based authorization, restricted tool schemas, validation, sanitized outputs and policy checks. Do not provide raw database or arbitrary URL execution tools to LLM. Reject malicious actions, not the entire grievance. Audit blocked commands with concise reason and no sensitive payload in public traces.

Protect personal data in UI, public portal and traces. Use human review for uncertain decisions. No automated rejection, liability decision or sensitive closure.

## 13. Multi-department orchestration — Extension 03

One incident/grievance may have many work orders. Each includes task ID, owner, department, deadline, priority, status, instructions, prerequisite IDs, progress history and evidence requirement.

Example: pipe repair by Water Supply and light inspection by Electricity begin in parallel; road work waits for pipe task completion. Use simple dependency table and graph cycle check. Kanban displays READY, BLOCKED, IN_PROGRESS, EVIDENCE_REVIEW and COMPLETED states. Backend prevents starting blocked work or declaring grievance closed while any required task remains incomplete.

Transfer: authorized officer requests reassignment with reason; record from/to, time, progress version and actor. If an unchanged task returns to a previously visited department without progress (A → B → A), stop transfer and escalate to senior officer, preserving transfer history. Notify new owner and log actual action. No graph DB required.

## 14. Field verification — Extension 04

Capture before photo (citizen or field officer), after photo (department officer) and optional/required citizen verification photo from feedback link. Browser requests camera and location consent and associates evidence with case/task. Store image bytes privately with metadata: latitude, longitude, GPS accuracy, device capture time/date, server receipt time, uploader role, evidence stage, file hash and perceptual hash. If permissions unavailable, accept alternative evidence for review rather than fabricating metadata.

Verification pipeline:
1. Check valid file type/size and access.
2. Exact duplicate detection using SHA-256.
3. Similar/reused images via perceptual hashing; cropped copies via OpenCV feature matching or equivalent.
4. Check available GPS/time plausibility and proximity (account for accuracy and offline upload).
5. Multimodal agent compares before/after and complaint context, explaining what changed, what matches, suspicious signals and uncertainty.
6. Missing timestamp, different location, reused or unclear evidence → request more evidence and/or human review; not proof of fraud.
7. Written assessment is advisory. GPS, timestamp and AI cannot conclusively prove a repair.

Officer may report resolved but closure is separately gated by policy, required task completion, review and citizen feedback. Demo uses team-owned sample photographs, with one plausible repair and one suspicious reused/cropped/mismatched image.

## 15. Silent citizens and poor connectivity — Extension 05

Web PWA caches application shell and unfinished draft/evidence in IndexedDB, queues confirmed submissions offline, retries on internet reconnection or app reopen, persists stable UUID across retries, displays pending/synced state and deletes unnecessary local sensitive content after sync. Browser background synchronization is optional where supported.

IVR saves each turn, summary, extracted fields and outstanding question. Returning caller is authenticated before resuming. WhatsApp/web share persistent sessions when citizen identity is securely linked.

Scheduler sends reminders for missing details or feedback. Urgent silent cases appear in restricted human attention queue. Silence never equals consent or confirmation. Do not auto-submit an unconfirmed draft or auto-close due to inactivity.

## 16. Recurring hotspots — Extension 06

Use incident-level records, broad locality/neighborhood, category similarity and dates to identify independent events occurring after earlier repairs. Identical reports within one event are duplicates, not recurring events. SQL aggregations and geo-distance/locality grouping are sufficient.

Admin GIS displays clustered incidents, categories, counts and recurrence trends. Show historical grievance IDs, dates and locations, possible root cause, uncertainty and proposed preventive inspection. An LLM may summarize the pattern but must not claim verified causation. Example: separate leaks several months apart near the same road suggest inspecting the pipeline. Officer reviews and decides on preventative work. Public maps use broad anonymized areas, never precise private locations.

## 17. Predictive SLA and escalation — Core C5 + Extension 07

### Predictive alerts

Compute baseline deadline from original submission and active policy SLA. Estimate likely total resolution duration from valid historical resolved cases by category/department, falling back to broader aggregates if sparse. Combine workload, age and blocked tasks using configurable simple rules. Flag probable breaches BEFORE the deadline, show reasons and confidence/limitations, send supervisor alert, and deduplicate repeated alerts. Distinguish predictive alerts from actual deadline breaches. No production accuracy claim from synthetic history.

### Escalation

On explicit citizen dispute OR missed current service deadline, process a trigger exactly once:
- Duty officer → supervisor.
- Supervisor → senior officer.
- Senior officer deadline missed → mandatory human intervention flag and alert.
- Senior-level disputes remain under senior/human intervention rather than inventing higher automatic authority.

Assign owner, set new configured escalation deadline, notify owner, execute mock escalation API and preserve original ID, original submitted_at, all evidence, previous deadlines, reasons and actor history. Use a unique trigger event key (e.g. grievance + deadline version or dispute ID) and atomic transaction to avoid repeated escalation. A new legitimate trigger can cause the next level; replay cannot.

### Simulated clock

Super admin demo control advances a demo-only clock offset (e.g. +1 day, +3 days). Use an injectable clock for SLA checks, scheduler and audit demo timestamps; do not modify server clock. A button invokes the same production-style escalation service and displays owner, deadline, history. Isolate demo mode/fixtures from real cases. Demonstration: citizen disputes resolved case, supervisor receives ownership and deadline; advance time past next deadline; senior officer receives ownership; replay trigger has no duplicate transition; senior misses deadline → human intervention.

## 18. Citizen notifications and dispute loop

Notify citizens on registration, assignment, progress, delays, resolution reported, reopened/escalated and closure. Support preferred language and channels (WhatsApp, email, SMS; mock acceptable for judging). Log actual delivery outcome separately from queued/simulated. Retry failures with bounded backoff and unique event/channel/recipient keys.

Send secure resolution feedback link with expiring signed token or authenticated portal. Show permitted complaint summary and redacted evidence, then allow:
- Yes, issue resolved — explicit confirmation.
- No, problem persists — dispute, comments and camera capture of current condition with GPS/date/time.
- Additional clarification/evidence.

Dispute reopens original grievance and triggers escalation. Feedback tokens are scoped to one citizen and grievance; deduplicate repeated responses and prevent unauthorized access. For informational cases, photo should not be required unless policy explicitly needs it. Never close from silence. Every notification and feedback event belongs to the individual grievance even when incident is shared.

## 19. Practical lifecycle and database model

Recommended status progression (names may vary): DRAFT → CONFIRMED → REGISTERED → ASSIGNED/HUMAN_REVIEW → IN_PROGRESS → EVIDENCE_REVIEW → RESOLUTION_REPORTED/AWAITING_CITIZEN_CONFIRMATION → CLOSED. From resolution reported or closed, valid dispute → REOPENED → ESCALATED / IN_PROGRESS. Escalation ownership is tracked independently of status. Informational cases can skip physical work/evidence steps where policy permits. Use explicit allowed transitions and server-side guards; never let a UI drag-drop bypass policy.

Minimal logical tables (adapt to existing schema; not a finalized migration):
| Entity | Important data |
|---|---|
| users / roles | Citizen and staff identity, role, department, contact preferences; protected access |
| departments | Imported directory and authorized assignments |
| category_policies | Active category config, SLA, flags, version, assignee |
| policy_versions | Normalized schema/config snapshots, validation and update checksum |
| conversation_sessions | Channel, verified citizen, draft JSON, summary, missing fields, revision, confirmation |
| historical_grievances | Imported dataset and vector reference |
| incidents | Category/location, incident status, time window, linked recurrence context |
| grievances | Unique reference, citizen, incident, description, dynamic fields, priority, sentiment/confidence, status, original submission, current deadline/level, policy version, idempotency key |
| work_orders | Incident/grievance association, owner, department, action, due date, status, progress |
| task_dependencies | Task and prerequisite IDs |
| transfer_history | From/to, actor, reason, progress version, time |
| evidence | Private object/path, metadata, checks, assessment, review result |
| feedback | Citizen choice, comments, photo reference, token/event ID |
| escalation_history | Trigger unique key, prior/new owner, previous/new deadline, reason |
| grievance_events / audit_logs | Immutable timeline and policy/tool audit |
| notification_outbox / jobs | Event, channel, recipient, status, attempts, next retry |
| knowledge_documents / chunks | Source/version/page, text, embedding |
| historical_embedding records | Complaint vector and model metadata |

Use uniqueness constraints for submission/trigger/update/event keys and foreign keys for integrity. Work-order deduplication should account for active task identity and intended update, not suppress legitimate new tasks. Store times consistently (UTC; display IST). Protect uploaded files and PII from public APIs. Store secrets in environment variables.

## 20. API surface (suggested, not required exact paths)

| Route | Purpose |
|---|---|
| POST /api/intake/messages | Process one citizen message or voice transcript |
| GET /api/intake/sessions/{id} | Resume verified draft |
| POST /api/intake/sessions/{id}/confirm | Confirm current draft and submit idempotently |
| POST /api/channels/ivr/webhook | Authenticated IVR event adapter |
| POST /api/channels/whatsapp/webhook | Verified WhatsApp event adapter |
| GET /api/categories; GET /api/departments | Active policies/routing directory |
| GET /api/grievances/{id} | Authorized tracking/detail |
| GET /api/grievances/history | Restricted historical search |
| GET /api/incidents/{id} | Restricted grouped case/work status |
| GET /api/department/work-orders | Department Kanban query |
| PATCH /api/work-orders/{id}/status | Authorized state transition |
| POST /api/work-orders/{id}/transfer | Validated transfer with loop detection |
| POST /api/grievances/{id}/evidence | Upload before/after/current evidence |
| POST /api/feedback/{token} | Verify and process confirm/dispute |
| POST /api/admin/policies/validate | Validate abstract update format |
| POST /api/admin/policies/apply | Apply update atomically |
| GET /api/admin/analytics; GET /api/admin/hotspots | Governance performance and recurrence |
| POST /api/demo/clock/advance | Super-admin demo-only time advance |
| POST /api/mock-webhook | Mock work-order, resolution and escalation action |
| GET /api/admin/audit-logs | Authorized structured audit |
| GET /api/super-admin/health | Agent, provider, scheduler and queue metrics |
| GET /api/public/grievances; GET /api/public/stats | Sanitized transparency data |

Validate request schemas and access controls server-side. Return consistent error responses and correlation IDs. Route/resolve/escalate via service methods; APIs should never directly set arbitrary states. These endpoints are proposals, not a commitment to breaking existing project APIs.

## 21. User interfaces and access control

One frontend, separate route groups with backend permissions.

### Citizen web app
Chat, language selection, text/voice, structured confirmation, camera/GPS permission, offline status, complaint reference and status timeline, secure resolution feedback/dispute. Accessible simple UI for mobile and low-bandwidth users.

### Department panel
Login scoped to department and role; Kanban with assignment, progress, blocked tasks, evidence review, completion. Details show AI summary, sentiment, confidence, policy reason, retrieved historical cases and short recommended solution, structured task plan, linked incident/member reports (redacted as required), owner, SLA countdown and risk, dependency graph/list, transfer history, upload evidence. No unrestricted access to other departments.

### Admin panel
All authorized departments' operational performance; pending/resolved cases, delays, average durations, SLA compliance and risk, workloads and bottlenecks, review/escalation queues, policy upload/validation/version history, GIS recurrence map and preventive recommendations. Sensitive details only for explicitly authorized reviewers.

### Super admin panel
Technical metrics: model/token usage and costs, speech/telephony costs and call durations, notification costs, trace IDs/links, latency/error rates, job queues, failed/retry events, provider configuration (never expose secrets), security/audit summaries, simulated clock. Label estimated vs actual cost and unknown prices; do not invent rates. Super admin technical access does not automatically grant access to sensitive complaint content.

### Public transparency portal
Anonymized public issue list, status, elapsed/resolution duration and department aggregates/SLA performance. Suppress sensitive and identity-hiding records, identifiers, photos, precise locations and any data likely to re-identify citizens. Provide private citizen tracking through authorized link/login, not public lookup of raw cases. Label synthetic demo data and AI assessments appropriately.

## 22. Observability, audit and responsible AI

Integrate Langfuse (preferred) or LangSmith. Create trace per intake/decision/verification workflow; spans for extraction, RAG, policy gate, state-changing tool, webhook, notification and agent hand-off. Record model, latency, usage, error, confidence, retrieved IDs, concise policy rationale and action result. Expose sanitized dashboard link for judges. Do not log private model reasoning or raw PII, secrets, contact info or exact personal GPS in public traces.

For every AI action, use reserved actor AI_SYSTEM, not human identity. Example:
```json
{
  "actor": "AI_SYSTEM",
  "agent": "decision",
  "model": "configured-model",
  "confidence": 0.92,
  "timestamp": "2026-12-29T12:00:00Z",
  "action": "create_work_order",
  "affected_record_id": "CASE-DEMO-001",
  "policy_version": 1,
  "policy_rule": "category routing and authorized task",
  "reasoning": "Active category permits routing; two historical cases support inspection.",
  "retrieved_case_ids": ["GRV-00021"],
  "result": "success",
  "trace_id": "demo-trace"
}
```
The reasoning field contains a concise decision explanation, not hidden chain-of-thought. For deterministic steps use reference to the triggering model or null when genuinely not applicable; record operator for human decisions. Never fabricate confidence or successful execution. Public traces sanitize all linked identifiers/content as necessary. Audit failed and blocked actions, not only successes.

Security minimum: authentication and RBAC, validated webhook signatures, secure feedback tokens, restricted tools, upload validation, input/output validation, access-controlled private evidence, no hard-coded credentials, redacted public projections, configurable retention and secure local drafts. Acknowledge model error and uncertainty. Human reviewers remain accountable for sensitive/equivocal cases.

## 23. Suggested repository organization

```text
PROJECT_CONTEXT.md
README.md
.env.example
docker-compose.yml
data/
  seed/                      # original organizer CSVs
  municipal_pdfs/             # approved docs only
backend/
  app/
    main.py
    core/                     # config, auth, database, clock
    api/                      # routes and channel webhooks
    models/                   # relational entities
    schemas/                  # Pydantic contracts
    agents/                   # intake, decision, verification
    services/                 # policy, grievance, incident, tasks, SLA, evidence, audit
    rag/                      # embeddings, history search, municipal search
    integrations/             # Sarvam, IVR, WhatsApp, email/SMS, mock webhooks
    jobs/                     # scheduler and outbox
  migrations/
  tests/
frontend/
  src/
    pages/                    # citizen, department, admin, superadmin, public
    components/
    api/
    offline/
docs/
  demo-scenarios.md
  api.md
```

This is a suggested modular organization, not a mandate to create empty directories or replace existing code.

## 24. Implementation order

1. Import datasets, schema, auth, base API, audit foundation and provider adapters.
2. Core web intake: structured draft, missing fields, confirmation, persistent session, registration.
3. Historical RAG and municipal PDF RAG (approved docs), classification, policy checks, priority, duplicate grouping and routine resolution.
4. Real work-order creation/mock dispatch, department Kanban, dependencies, circular transfer guard.
5. Abstract live policy importer and versioned schema, migration of affected open grievances.
6. SLA predictions, deadlines, escalation idempotency, simulated clock, reminders and outbox.
7. Evidence capture and anti-spoofing, citizen feedback, dispute/reopen.
8. Offline web flow, IVR context recovery, WhatsApp adapter and notifications; mock integrations first if credentials missing.
9. Admin GIS, analytics, public portal, super-admin cost and health view.
10. Langfuse trace coverage throughout development; sanitize and verify link, integration tests, README and demo recording.

Prioritize working compulsory flows over visual polish. Do not wait for paid integrations to implement/test core functionality.

## 25. Acceptance and demonstration checklist

| Test | Expected outcome |
|---|---|
| Marathi/Hindi/English informal text and voice | Structured fields; follow-ups; complete summary; explicit confirmation before ticket |
| Routine eligible case with approved municipal PDF | Cited answer, explicit feedback, policy-authorized auto-resolution state and actual webhook |
| Sensitive/identity-hiding case | Authorized human review; no auto-close; hidden identity |
| Low confidence or missing source | Human review, no fabricated answer |
| Historical retrieval | Top-k case IDs, similarity, resolution context, concise officer recommendation and policy rationale |
| 3 citizens same active issue | 3 grievance IDs, 1 incident, coordinated work, individual updates |
| Repeat original submission UUID | Same ID, no repeated work order |
| Predicted delay before SLA | Proactive supervisor alert with historical/workload explanation |
| Runtime policy update | Open case department/deadline/required question change; original date and ID preserved; new cases use rules |
| Invalid or repeated policy version | Prior policy retained on error; no duplicate work orders |
| Injected administrator access instruction | Genuine water complaint continues; unauthorized action blocked and audited |
| Injection in historical/PDF text | No tool or permission bypass |
| Multi-department task plan | Parallel tasks ready, dependent road repair blocked until pipe task completed |
| A → B → A unchanged transfer | Stop loop, preserve history, alert senior officer |
| Before/after plausible repair | Explain observed change and uncertainty |
| Reused/cropped/different location or missing metadata | Evidence flagged, explanation and human review/additional evidence |
| Web offline submission/reconnection | Pending draft syncs; exactly one reference |
| IVR disconnected and caller returns | Verified session recovered, summary given, continue missing fields |
| Citizen silence | Reminder/urgent human review, no implied confirmation |
| Separate repeated leaks months apart | Distinguish recurrence from duplicate incident; cite IDs, dates, locations and propose inspection |
| Feedback dispute | Same grievance reopened; owner escalated; old evidence/history retained; new deadline |
| Simulated supervisor SLA missed | Senior escalation; trigger replay does not duplicate; later senior breach human intervention |
| Notification/webhook failures | Retry safely; accurate execution/delivery log |
| Unauthorized department/public access | Denied, no PII exposure |
| Trace and audit | Intake to RAG to policy to tool hand-off visible; AI_SYSTEM action records and sanitized public trace |

### Submission checklist

- GitHub source repository with README explaining setup, architecture, mock APIs, dataset seeding, environment variables, demo credentials safely, and test scenarios.
- Publicly accessible sanitized Langfuse/LangSmith trace link.
- 2–5 minute walkthrough showing (1) eligible routine automated resolution, (2) sensitive case retained for human review, (3) duplicate grouping or escalation.
- Demonstrate every extension's individual required demo check in live judging/test suite.
- Actual deployment is optional; local reproducible execution sufficient.
- Evaluation categories: real-world understanding 20%, technical/agentic quality 20%, innovation 15%, feasibility 15%, responsible AI/security/privacy 10%, accessibility/inclusion 10%, observability/demo 10%.

## 26. External dependencies, unresolved choices and implementation constraints

- Actual official V2–V4 policy update payloads not yet received: keep importer adapter abstract, implement required behavior and test with labeled synthetic fixtures meanwhile.
- Official municipal PDFs not yet verified/collected: acquire authorized relevant documents and map eligible categories before demonstrating document-grounded routine closure. Never invent documents or claim sample history is official.
- Select LLM and multilingual embedding providers, Sarvam voice credentials and telephony provider; WhatsApp, SMS and email credentials/costs remain to be checked. Do not promise free calls or WhatsApp.
- Final SLA risk method, priority weights, similarity/distance/time thresholds, confidence threshold, escalation durations, retention and image-review thresholds are configurable proposed choices, not organizer-defined values.
- Confirm actual repo structure and existing implementation before changing it.
- All features described are planned design; implementation correctness, integration costs, availability, prediction performance and photo verification reliability still need testing.

## 27. Instruction to the developer / coding assistant

Read this document and source brief before changing the project. Keep the architecture small and modular. Preserve already working code and user-selected technologies unless a change is necessary. Implement functional backend actions, not mock UI-only demonstrations. Prioritize the six agentic capabilities and all seven extensions; do not remove a compulsory feature for convenience. Use mock external adapters where the official brief permits, clearly label them, and never contact synthetic directory entries. Validate data, perform authorized state transitions, preserve original IDs and timestamps, enforce human review, and record every AI action. Write tests for normal, adversarial and retry scenarios. Report unsupported integrations, assumptions and incomplete functionality honestly.

The project is complete only when the end-to-end acceptance scenarios and mandatory deliverables work and have been verified.
