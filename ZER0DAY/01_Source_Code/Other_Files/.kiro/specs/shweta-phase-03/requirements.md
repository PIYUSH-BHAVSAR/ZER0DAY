# Phase 03 Requirements — Admin Governance Workspace (concise)

Owner: Shweta Kidile · Branch: feature/shweta · Scope: admin feature only.

## In scope (routes preserved)
- `/admin` — analytics dashboard: metrics (total grievances, distinct incidents, open, pending, resolved, closed, reopened, human-review, escalated, predicted at-risk, actual breaches, average valid resolution duration, SLA compliance with denominator), filters (date range, department, category, priority, grievance status, clear-all), accessible SVG visualizations (department workload, category distribution, status distribution, registration/closure trend, SLA compliance comparison, at-risk vs overdue) each with a table alternative.
- Department comparison (sortable/filterable; blocked, incidents, average resolution, at-risk, overdue; drill-down marked unavailable pending backend permission contract) and bottleneck panel (advisory AI recommendations, uncertainty shown).
- `/admin/reviews` — central queue with reason-coded categories incl. sensitive/identity-hiding/low-confidence/uncertain routing/evidence review/silent citizen/reopened/missed SLA/senior intervention; explicit confirmation for consequential actions; rejecting an AI proposal never rejects the grievance; restricted items redacted.
- `/admin/policies` — active policy card, category master table with dynamic field definitions (name/type/required/allowed values/validation metadata), flexible upload (file metadata only; backend parses), separate validation (schema errors, unknown department/category references, invalid SLA values, duplicates, warnings), old/new change preview with impact counts, explicit apply dialog (pending lock, no-op on repeat, stale-preview rejection, partial reconciliation), version history with reconciliation records preserving original submission dates and deadline history.
- `/admin/sla-config` — category-level initial SLA + supervisor and senior escalation durations; current config display (unit, effective timestamp, scope, policy version, actor, history); positive-number client validation; effect on existing vs future cases shown as pending where backend contract is undefined.
- `/admin/escalations` — queues distinguishing predicted risk vs actual breach, supervisor/senior/urgent-silent/reopened/mandatory-human-intervention records with original submission date, baseline/previous/current deadline, effective time, reason, trigger reference, processed timestamp; duplicate trigger shown as backend no-op; senior breach requires human intervention.
- `/admin/hotspots` — SVG broad-locality cluster map (no private coordinates, sensitive locations never plotted) with table fallback and filters (category, department, locality, date range, recurrence severity); hotspot detail distinguishing duplicate complaints (N grievances → 1 incident) from independent recurring incidents, historical incident dates, previous repairs, authorized historical references, advisory root-cause hypothesis with uncertainty and preventive inspection recommendation requiring admin approval.

## Acceptance criteria (selected, testable)
- WHEN analytics filters change THEN metrics, tables and chart data all derive from the same filtered dataset; grievance/incident/work-order counts never conflated; citizen-confirmed closed excludes resolution-reported.
- WHEN SLA compliance denominator is unavailable THEN the metric renders "—" (unknown), never 0.
- WHEN an unauthorized role or a restricted review item renders THEN action buttons are absent; backend authorization remains mandatory.
- WHEN a review action rejects an AI proposal THEN the linked grievance reference remains present and not rejected.
- WHEN policy validation fails THEN apply is impossible and the active policy version is unchanged; WHEN a stale preview reference is applied THEN the adapter returns a simulated rejection; WHEN an already-applied validation reference is reused THEN a no-op result with unchanged active version is returned.
- WHEN a valid policy is applied THEN category master reflects the new version after refetch, newly required dynamic fields are visible, original grievance submission dates remain unchanged, and history records reconciliation counts.
- WHEN SLA configuration receives a non-positive value THEN the client rejects it before any request; successful simulated updates are labeled `[Simulated]`.
- WHEN an escalation record is senior-level breached THEN it is displayed as mandatory human intervention with previous/new ownership and deadlines; duplicate triggers render as no-op.
- WHEN hotspots render THEN duplicate reports and independent recurrences are counted separately and root-cause content is labeled advisory.
- WHEN map tiles/data are unavailable THEN the accessible table view still renders all hotspot data.
- WHEN any mock mutation runs THEN results carry `simulated: true`; real-mode methods throw pending-contract errors naming the proposed endpoint and never fall back to mock data.
- WHEN verification runs THEN tsc, eslint, vitest (42 prior + new tests) and vite build all exit 0, and department/citizen/public modules remain untouched.

## Out of scope
Real backend integration, rollback, demo clock (Phase 05), evidence camera workflow (Phase 04), executing or parsing uploaded policy files in the frontend, recalculating authoritative deadlines, frontend escalation triggering, department/super-admin/public module changes.
