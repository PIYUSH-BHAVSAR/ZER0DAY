# Phase 02 Requirements — Department Workspace (concise)

Owner: Shweta Kidile · Branch: feature/shweta · Scope: department feature only.

## In scope
- Kanban board (5 columns: READY, BLOCKED, IN_PROGRESS, EVIDENCE_REVIEW, COMPLETED) replacing WorkOrdersPage; card click opens `/department/work-orders/:id`; filters (search, priority, status, category, officer, SLA risk, overdue-only) and Kanban/table toggle; horizontal scroll; loading/empty/error states. No drag-and-drop; transitions governed by `allowedActions`.
- Department dashboard extension: evidence-review metric, urgent work, upcoming deadlines, recently assigned, blocked dependencies, pending human-review count linking to `/department/review`; grievance/incident/work-order counts kept separate.
- Work-order detail workspace: header (ID, status, priority, SLA, allowed actions), grievance summary, AI decision panel, historical RAG panel, municipal RAG panel, resolution plan, dependency panel, SLA details panel, incident panel, transfer history, activity timeline.
- Simulated actions (mock mode only, always labeled simulated): start work, progress update, transfer with loop rejection, human-review request. Evidence submission stays a planned-feature state until Phase 04.
- Department human-review queue page listing reason-coded review items with permission-aware actions.

## Acceptance criteria (EARS-style)
- WHEN a work order has status S THEN its Kanban card appears only in column S.
- WHEN filters are applied THEN only matching cards/table rows remain; overdue-only shows only `slaRisk === "OVERDUE"`.
- WHEN a card is clicked THEN navigation goes to `/department/work-orders/:id`.
- WHEN detail data loads THEN AI recommendation is visibly labeled as not executed, confidence labeled as not guaranteed accuracy, unknown values render "—" or "Unknown".
- WHEN historical/municipal evidence arrays are empty THEN panels render explicit empty states.
- WHEN similarity scores are shown THEN they are labeled "retrieval similarity", never probability.
- WHEN a work order is blocked THEN dependency panel shows the blocking reason and no start action is offered.
- WHEN SLA risk is predicted but not breached THEN panel shows AT RISK with Actual breach: No; WHEN breached THEN Actual breach: Yes; original submission date is preserved and rendered from backend/fixed fixture time.
- WHEN a transfer targets the department the work order previously returned from THEN mock adapter returns a simulated TRANSFER_LOOP_DETECTED rejection.
- WHEN an incident exists THEN panel shows incident ID, related grievance refs and linked work orders as distinct counts.
- WHEN review items render for an unauthorized role THEN action buttons are absent; restricted items show no actions.
- WHEN mock mutations run THEN results carry `simulated: true` and a "Simulated" message; real adapter methods throw pending-contract errors and never return mock data.
- WHEN verification runs THEN `tsc --noEmit`, `eslint src tests`, `vitest run` (all Phase 01 tests preserved), `vite build` all exit 0.

## Out of scope
Real backend integration, evidence camera/GPS workflow (Phase 04), admin/super-admin review management (Phase 03), citizen modules, frontend SLA computation/escalation triggering, plan generation.
