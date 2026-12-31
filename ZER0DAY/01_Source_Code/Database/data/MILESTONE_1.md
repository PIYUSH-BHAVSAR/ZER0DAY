# Milestone 1 | Database design and dataset analysis

Piyush Bhavsar · Design for review · No schema changes or database writes

## What the sample supports

The participant guide sections 1–5, dataset notes and supplied problem statement define a synthetic Nanded scenario. The actual judging cases will be unseen. Keep every source ID and distinguish historical facts, current policy and live activity. No sample contact or webhook may be dispatched. No municipal PDF was supplied for retrieval. The dataset guide describes the challenge and is excluded from the municipal corpus.

| Input | Rows | Columns | Key | Use |
|---|---:|---:|---|---|
| Department directory | 20 | 10 | department_id | Synthetic routing destinations |
| Category master | 30 | 12 | category_id within version | V1 policy and SLA |
| Mock history | 800 | 20 | grievance_id | Precedents and descriptive statistics |

All rows parsed as UTF-8 CSV with expected widths. Zero missing or repeated primary IDs, orphan references, invalid booleans, nonpositive SLAs or reversed dates. Department labels match the directory. All 800 historical department mappings, category labels, priorities, SLA days and privacy flags match V1. This agreement is specific to this batch.

- 19 category labels cover 30 subcategories. Route by ID. All 20 departments share the same district-wide mapping covering 16 talukas. All history talukas fall within their mapping. There are 51 distinct locality strings. The sample cannot validate fine-grained jurisdiction or distance.
- D009 (Women and Child Development Department) has no V1 category assignment. Keep it. Do not infer a mapping from its name.
- Five rows have both privacy flags set (C010, C017, C018, C026, C030). Of 127 corresponding historical cases, all 61 completed cases list a human officer. Test each flag independently in future fixtures. The other 25 categories permit consideration of automation subject to additional checks.
- 690 distinct complaint strings across 800 IDs. Repeated wording accounts for 110 extra rows. Keep them all. No ground-truth incident labels, verified identity, precise coordinates or time of day are available to assess duplicate detection.
- 93 AI_SYSTEM_DEMO records have ai_auto_closed=true. 63 say Closed and 30 say Resolved. Feedback is Satisfied for 16, Partially satisfied for 28, Not satisfied for 30 and No feedback received for 19. Retain actor, status, flag and feedback independently. None establishes explicit consent for live closure.

## SLA baseline

Submissions span 2024-01-06 through 2026-10-30. The only blanks are resolution_date and resolution_text for the same 304 unfinished records (220 In Progress, 84 Submitted). Exclude them from elapsed-to-resolution samples. They remain available for workload context.

For 202 Resolved and 294 Closed rows, subtract submission_date from resolution_date in calendar days. Durations range from 1 to 18 days with median 7. A strict comparison against the recorded SLA yields 324/496 (65.3%) above SLA. Equality counts as on time. This completed-case statistic excludes unfinished cases and cannot establish predictive accuracy. Live deadlines need agreed timezone, working-day rules and escalation durations.

| Category | Cases | Completed | Median days | Above SLA | V1 days |
|---|---:|---:|---:|---:|---:|
| C001 | 27 | 17 | 10 | 13 | 5 |
| C002 | 30 | 20 | 8.0 | 11 | 7 |
| C003 | 30 | 22 | 5.0 | 16 | 3 |
| C004 | 31 | 19 | 10 | 16 | 5 |
| C005 | 23 | 19 | 3 | 11 | 2 |
| C006 | 23 | 13 | 5 | 11 | 2 |
| C007 | 20 | 13 | 7 | 10 | 4 |
| C008 | 30 | 18 | 5.0 | 16 | 2 |
| C009 | 28 | 18 | 7.0 | 11 | 5 |
| C010 | 20 | 11 | 3 | 8 | 1 |
| C011 | 28 | 16 | 9.5 | 12 | 5 |
| C012 | 28 | 21 | 5 | 16 | 2 |
| C013 | 30 | 18 | 9.5 | 7 | 10 |
| C014 | 7 | 4 | 11.5 | 0 | 15 |
| C015 | 32 | 18 | 9.5 | 13 | 7 |
| C016 | 35 | 22 | 9.0 | 13 | 7 |
| C017 | 29 | 15 | 6 | 13 | 1 |
| C018 | 32 | 19 | 5 | 17 | 1 |
| C019 | 28 | 20 | 9.5 | 8 | 10 |
| C020 | 33 | 23 | 8 | 12 | 7 |
| C021 | 30 | 18 | 6.5 | 10 | 5 |
| C022 | 28 | 18 | 6.5 | 7 | 7 |
| C023 | 28 | 21 | 6 | 12 | 5 |
| C024 | 33 | 22 | 4.0 | 14 | 3 |
| C025 | 28 | 20 | 8.0 | 12 | 7 |
| C026 | 30 | 8 | 4.0 | 7 | 1 |
| C027 | 21 | 7 | 5 | 7 | 1 |
| C028 | 25 | 16 | 4.0 | 8 | 3 |
| C029 | 17 | 12 | 6.0 | 8 | 5 |
| C030 | 16 | 8 | 6.5 | 5 | 3 |

## Source dictionary

All fields required except the two marked nullable. Preserve free text and original status strings. Distinct counts exclude empty cells. The source ID column becomes the historical key even when exposed under a different internal name.

### department_directory.csv

SHA-256 `b4d2be047f36ad622db6fdedd98284b4c3b20996321df671a4a9e21b162938b1`

| Column | PostgreSQL | Distinct | Blank |
|---|---|---:|---:|
| department_id | text | 20 | 0 |
| department_name | text | 20 | 0 |
| service_scope | text | 20 | 0 |
| jurisdiction_type | text | 1 | 0 |
| jurisdiction_mapping | text | 1 | 0 |
| contact_email_demo | text | 20 | 0 |
| contact_channel | text | 1 | 0 |
| mock_webhook_id | text | 20 | 0 |
| is_real_contact | boolean | 1 | 0 |
| notes | text | 1 | 0 |

### grievance_category_master.csv

SHA-256 `ac74d7cf079cba9f1d4d668151be216285b42eac82a6e021c1fd0c6404e74c94`

| Column | PostgreSQL | Distinct | Blank |
|---|---|---:|---:|
| category_id | text | 30 | 0 |
| category | text | 19 | 0 |
| subcategory | text | 30 | 0 |
| responsible_department_id | text | 19 | 0 |
| responsible_department | text | 19 | 0 |
| default_assignee | text | 19 | 0 |
| sla_days | integer | 8 | 0 |
| sensitive | boolean | 2 | 0 |
| identity_hiding | boolean | 2 | 0 |
| default_priority | text | 4 | 0 |
| auto_resolution_allowed | boolean | 2 | 0 |
| policy_note | text | 2 | 0 |

### mock_grievance_history.csv

SHA-256 `75c0dc27811ea86db86975f81e061a1940b7dbb8a1eeadf1c02e0b1754d3418e`

| Column | PostgreSQL | Distinct | Blank |
|---|---|---:|---:|
| grievance_id | text | 800 | 0 |
| complaint_text | text | 690 | 0 |
| category_id | text | 30 | 0 |
| category | text | 19 | 0 |
| subcategory | text | 30 | 0 |
| department_id | text | 19 | 0 |
| broad_location_taluka | text | 16 | 0 |
| broad_location_locality | text | 51 | 0 |
| submission_date | date | 559 | 0 |
| resolution_date | date nullable | 402 | 304 |
| status | text | 4 | 0 |
| resolution_text | text nullable | 38 | 304 |
| citizen_feedback | text | 5 | 0 |
| priority | text | 4 | 0 |
| sla_days | integer | 8 | 0 |
| sensitive | boolean | 2 | 0 |
| identity_hiding | boolean | 2 | 0 |
| resolution_actor | text | 3 | 0 |
| ai_auto_closed | boolean | 2 | 0 |
| data_origin | text | 1 | 0 |


## Proposed PostgreSQL relationship model

One database with pgvector. Text keys preserve organizer identifiers. Operational entities use UUID primary keys and UTC timestamptz fields. Arrows show foreign key relationships. A grievance can await incident assignment.

```mermaid
erDiagram
  departments ||--o{ category_policies : routes
  policy_versions ||--o{ category_policies : defines
  category_policies ||--o{ historical_grievances : snapshot
  departments ||--o{ historical_grievances : handled
  historical_grievances ||--o{ historical_embeddings : embeds
  knowledge_documents ||--o{ knowledge_chunks : contains
  users ||--o{ role_grants : holds
  departments o|--o{ role_grants : scopes
  users ||--o{ conversation_sessions : owns
  conversation_sessions ||--o{ messages : records
  conversation_sessions ||--o| grievances : confirms
  category_policies ||--o{ grievances : governs
  incidents o|--o{ grievances : groups
  incidents ||--o{ work_orders : coordinates
  departments ||--o{ work_orders : receives
  work_orders ||--o{ task_dependencies : dependent
  work_orders ||--o{ task_dependencies : prerequisite
  work_orders ||--o{ transfer_history : records
  grievances ||--o{ grievance_events : tracks
  grievances ||--o{ feedback : receives
  grievances ||--o{ escalation_history : escalates
  grievances ||--o{ evidence : supports
  work_orders o|--o{ evidence : documents
  grievances ||--o{ review_queue : requires
  grievances ||--o{ sla_alerts : flags
  grievance_events ||--o{ notification_outbox : triggers
  notification_outbox ||--o{ delivery_attempts : records
```

### Keys and transaction boundaries

| Area | Proposed constraints and writes |
|---|---|
| Import | seed_batches has unique content checksum, timestamp, source and counts. departments uses department_id PK. Preserve demo contact fields inert. historical_grievances uses grievance_id PK, department FK and composite source policy FK. No imported record creates a live ticket. |
| Policy | policy_versions has unique sequence and checksum, partial unique active flag and transactional activation. category_policies PK (version_id, category_id), department FK, positive SLA, JSONB required fields and a check disallowing auto eligibility when either safety flag applies. Retain original and effective policy references on live records. |
| Identity | users and department-scoped role_grants control access. Keep verified channel links separate from user-supplied text. Restrict private data and evidence by owner and reviewer role. Public aggregates use explicit allowlists. |
| Intake | One draft per session with owner, language, JSONB facts, schema version and revision. Unique message key per verified channel/provider and sender. Stage attachments privately against draft. Lock reviewed revision, recheck policy and explicit confirmation. Unique session and (citizen_id, client_submission_id) on grievances. Replays return the stored reference, changed payloads conflict. |
| Registration | Insert grievance, immutable public tracking reference, submitted_at, priority inputs, current status, deadline, event and outbox in one transaction. Uncertain classification stays in restricted draft review until a valid policy is identified. Keep individual feedback and notifications when reports share one incident. Recurrences get new incident IDs. |
| Work | Unique (incident_id, task_key). Use a version counter for concurrent edits. Dependency PK (task_id, prerequisite_id), reject self-edges, cross-incident edges and cycles under incident lock. Check prerequisites before progress. Append transfer reason, owner and progress version to detect loops. |
| Verification | Evidence stores private object reference, stage, uploader, capture and receipt times, optional consented GPS, hashes and review result. Keep disputed evidence. Verify any linked task belongs to the same incident. Review queue records reason and authorized reviewer. Feedback has unique event key. Never treat silence as consent. |
| Closure | Lock the grievance and recheck active policy, human review, evidence, completed tasks and explicit feedback. Sensitive or identity-hidden cases require human handling. Informational automation needs current approved citations and sufficient confidence. Physical work cannot close on a recommendation. |
| Deadlines | Preserve original submitted_at, baseline due_at, current due_at and owner level separately. Keep level durations in versioned configuration. Unique escalation trigger per deadline revision or dispute event. A dispute reopens the same ID. Senior breach goes to human intervention. Keep predicted alerts distinct from actual escalations. |
| Reliability | One APScheduler worker with DB job leases. Outbox uniqueness per event, recipient and channel. Record attempts, retry time, provider reference and simulation mode. Separate authorized mock action dispatch from notification delivery. Commit before external calls. |
| Audit | Append-only audit_logs keyed by UUID with correlation ID, optional grievance FK for pre-registration actions, actor, model, nullable confidence, retrieved IDs, rule version, concise reason, timestamp, tool result and trace ID. Use AI_SYSTEM for live AI actions. Redact traces. |

### Query and vector plan

- B-tree indexes on referencing keys, (citizen_id, submitted_at), (department_id, status, due_at) for work orders, (category_id, submission_date) for history and (category_id, locality, opened_at) for incident candidates. Partial indexes on active deadlines and pending outbox next_attempt_at. Verify with query plans before adding more.
- Historical retrieval embeds complaint_text with unique (grievance_id, model_version). Store live complaint embeddings separately by operational UUID for authorized duplicate matching. Filter by access, time and compatible geography. Similarity alone cannot merge reports.
- Municipal retrieval stores approved issuer, source, scope, version, effective date and page range. Unique (document_id, chunk_number, model_version) on knowledge_chunks. No municipal answers until verified sources exist.
- Choose vector dimensions after provider selection. Start with exact cosine search at this scale for a cosine-compatible model. Benchmark filtered recall and latency before adding HNSW. Never mix model spaces. Reindex under a new version before switching.

## Milestone 2 handoff

1. Review policy versioning, one-session-per-report assumption, eligibility for registration during uncertain classification, escalation calendar and role scopes with affected owners. Coordinate API fixtures separately. No endpoint changes here.
2. Use a single Alembic chain. Verify vector availability and create reference tables before dependent records. Test clean install and upgrade in isolated PostgreSQL. Defer dimension-specific vector columns until the model is agreed.
3. Stage UTF-8 CSVs with strict headers and row numbers. Parse explicit booleans and ISO dates. Reject malformed IDs, missing keys, invalid dates, unsafe policy combinations and broken joins before committing. Report file, row and column without complaint text.
4. Load departments, V1 policies and then history in one transaction. Preserve all source fields. Identical batches are no-ops. Stop on conflicting IDs or checksums pending review. Never overwrite an active later policy on reseed.
5. Reconcile counts and IDs against the source manifest, repeat import and verify no new rows. Exercise rollback with invalid fixtures. Check independently set privacy flags, equal SLA boundary, stale confirmation and cross-owner access. Keep fixture counts out of production rules.

Outstanding inputs include official V2–V4 payloads, approved municipal PDFs, provider/model choices and the separate extensions PDF. Extension planning follows PROJECT_CONTEXT until that document is available.
