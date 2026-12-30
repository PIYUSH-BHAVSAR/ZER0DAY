# Dashboard Foundation — Phase 01

**Owner:** Shweta Kidile  
**Branch:** `feature/shweta`  
**Status:** Phase 01 complete — mock data only, no real backend integration yet

---

## Phase 01 Scope

Establishes the modular frontend foundation for four application areas:

1. **Department Dashboard** — work order management for department officers
2. **Admin Dashboard** — grievance analytics for administrative staff
3. **Super Admin Dashboard** — system health and AI agent monitoring
4. **Public Transparency Website** — anonymised civic issue data for the public

All areas have working routes, layouts, navigation, reusable UI components, typed API contracts, and mock data fixtures. No real backend calls are made in Phase 01.

---

## Folder Structure

```
frontend/src/
├── app/
│   └── routes.ts                     # Top-level route assembly (do not modify)
├── features/
│   ├── citizen/                      # ARJAN — do not modify
│   ├── department/
│   │   ├── api/contracts.ts          # TypeScript types for Department API
│   │   ├── api/mock.ts               # Mock adapter (400ms simulated delay)
│   │   ├── api/real.ts               # Real adapter stub (throws, pending backend)
│   │   ├── api/index.ts              # Selects mock or real based on env var
│   │   ├── fixtures/department.fixtures.ts
│   │   ├── hooks/useDepartmentOverview.ts
│   │   ├── pages/DepartmentDashboard.tsx
│   │   ├── pages/WorkOrdersPage.tsx
│   │   ├── pages/WorkOrderDetailPage.tsx
│   │   ├── pages/DepartmentReviewPage.tsx  # PlannedFeature → Phase 02
│   │   └── routes.tsx
│   ├── admin/
│   │   ├── api/contracts.ts
│   │   ├── api/mock.ts
│   │   ├── api/real.ts
│   │   ├── api/index.ts
│   │   ├── fixtures/admin.fixtures.ts
│   │   ├── hooks/useAdminAnalytics.ts
│   │   ├── pages/AdminDashboard.tsx
│   │   ├── pages/ReviewsPage.tsx           # PlannedFeature → Phase 02
│   │   ├── pages/PoliciesPage.tsx          # PlannedFeature → Phase 02
│   │   ├── pages/HotspotsPage.tsx          # PlannedFeature → Phase 02
│   │   ├── pages/EscalationsPage.tsx       # PlannedFeature → Phase 02
│   │   ├── pages/SLAConfigPage.tsx         # PlannedFeature → Phase 02
│   │   └── routes.tsx
│   ├── super-admin/
│   │   ├── api/contracts.ts
│   │   ├── api/mock.ts
│   │   ├── api/real.ts
│   │   ├── api/index.ts
│   │   ├── fixtures/superadmin.fixtures.ts
│   │   ├── hooks/useSystemHealth.ts
│   │   ├── pages/SuperAdminDashboard.tsx
│   │   ├── pages/ObservabilityPage.tsx     # PlannedFeature → Phase 02
│   │   ├── pages/JobsPage.tsx              # PlannedFeature → Phase 02
│   │   ├── pages/AuditLogsPage.tsx         # PlannedFeature → Phase 02
│   │   ├── pages/DemoClockPage.tsx         # PlannedFeature → Phase 02
│   │   └── routes.tsx
│   └── public/
│       ├── api/contracts.ts
│       ├── api/mock.ts
│       ├── api/real.ts
│       ├── api/index.ts
│       ├── fixtures/public.fixtures.ts
│       ├── hooks/usePublicIssues.ts
│       ├── components/PublicLayout.tsx
│       ├── pages/LandingPage.tsx
│       ├── pages/TransparencyPage.tsx
│       ├── pages/PublicIssuesPage.tsx
│       ├── pages/NotFoundPage.tsx
│       └── routes.tsx
└── shared/
    ├── auth/DevRoleContext.tsx           # DevRole context + floating selector (dev only)
    ├── components/
    │   ├── Pending.tsx                   # Used by citizen routes — do not remove
    │   └── dashboard/
    │       ├── layout/
    │       │   ├── DashboardLayout.tsx   # Sidebar + header + Outlet wrapper
    │       │   ├── DashboardSidebar.tsx  # Collapsible nav sidebar
    │       │   ├── DashboardHeader.tsx   # Title + role badge
    │       │   └── MobileNav.tsx         # Hamburger drawer (Phase 01 foundation)
    │       └── common/
    │           ├── MetricCard.tsx        # KPI tile with loading skeleton
    │           ├── StatusBadge.tsx       # Work-order and grievance status pills
    │           ├── PriorityBadge.tsx     # Priority level pill
    │           ├── PageHeader.tsx        # Page title + optional back link
    │           ├── SectionCard.tsx       # Titled card container
    │           ├── DataTable.tsx         # Generic typed table with loading/error/empty
    │           ├── FilterBar.tsx         # Controlled filter inputs
    │           ├── LoadingState.tsx      # Spinner with ARIA role=status
    │           ├── EmptyState.tsx        # Empty data message
    │           ├── ErrorState.tsx        # Error with optional retry button
    │           ├── ConfirmDialog.tsx     # Modal dialog with focus trap
    │           ├── DemoModeBanner.tsx    # Yellow banner in mock mode
    │           ├── SLACountdown.tsx      # Pure-render deadline display
    │           ├── EventTimeline.tsx     # Vertical event timeline
    │           └── PlannedFeature.tsx    # Placeholder for unimplemented features
    ├── styles/global.css                 # @import tailwindcss + CSS custom properties
    └── utils/format.ts                   # formatISTDateTime, formatISTDate, timeAgo
```

---

## Ownership Boundaries

| Path | Owner |
|------|-------|
| `frontend/src/features/citizen/` | Arjan — do NOT modify |
| `frontend/src/features/department/` | Shweta |
| `frontend/src/features/admin/` | Shweta |
| `frontend/src/features/super-admin/` | Shweta |
| `frontend/src/features/public/` | Shweta |
| `frontend/src/shared/` | Shweta (additive changes only; Arjan imports `Pending.tsx`) |
| `frontend/src/app/routes.ts` | Shweta (assembles all routes) |
| `backend/` | Piyush — do NOT modify |

---

## Routes and Required Roles

| Route | Component | Role |
|-------|-----------|------|
| `/` | LandingPage | PUBLIC |
| `/transparency` | TransparencyPage | PUBLIC |
| `/public/issues` | PublicIssuesPage | PUBLIC |
| `/citizen` | Pending (Arjan) | PUBLIC |
| `/department` | DepartmentDashboard | DEPARTMENT_OFFICER |
| `/department/work-orders` | WorkOrdersPage | DEPARTMENT_OFFICER |
| `/department/work-orders/:id` | WorkOrderDetailPage | DEPARTMENT_OFFICER |
| `/department/review` | DepartmentReviewPage | DEPARTMENT_OFFICER |
| `/admin` | AdminDashboard | ADMIN |
| `/admin/reviews` | ReviewsPage | ADMIN |
| `/admin/policies` | PoliciesPage | ADMIN |
| `/admin/hotspots` | HotspotsPage | ADMIN |
| `/admin/escalations` | EscalationsPage | ADMIN |
| `/admin/sla-config` | SLAConfigPage | ADMIN |
| `/super-admin` | SuperAdminDashboard | SUPER_ADMIN |
| `/super-admin/observability` | ObservabilityPage | SUPER_ADMIN |
| `/super-admin/jobs` | JobsPage | SUPER_ADMIN |
| `/super-admin/audit-logs` | AuditLogsPage | SUPER_ADMIN |
| `/super-admin/demo-clock` | DemoClockPage | SUPER_ADMIN |
| `*` | NotFoundPage | PUBLIC |

> **Phase 01 note:** Route-level authentication guards are not enforced. Any path is reachable. Guards will be added in Phase 02 when the backend auth contract is confirmed.

---

## Mock and Real API Mode

Set `VITE_DASHBOARD_API_MODE` in `frontend/.env`:

| Value | Behaviour |
|-------|-----------|
| `mock` (default) | All APIs use fixture data with 400ms simulated delay. DemoModeBanner shown. |
| `real` | All APIs call real backend endpoints. Real adapters currently throw "not implemented" until backend contracts are confirmed. |

If the variable is unset, mock mode is used.

---

## Development Startup

```bash
cd frontend
npm install
npm run dev
```

The dev server starts at `http://localhost:5173` (strict port).

A floating **DEV ROLE PREVIEW** widget appears in the bottom-right corner in dev/mock mode. Use it to simulate different user roles without authentication.

---

## Running Tests

```bash
cd frontend
npx vitest run
```

Tests use `renderToStaticMarkup` from `react-dom/server` (SSR-compatible, no jsdom required).

---

## Pending Backend API Contracts

The following endpoints are needed to switch to real mode. All are currently stubs in `api/real.ts`:

| Feature | Endpoint | Real adapter file |
|---------|----------|-------------------|
| Department overview | `GET /api/department/overview` | `features/department/api/real.ts` |
| Department work orders | `GET /api/department/work-orders` | `features/department/api/real.ts` |
| Admin analytics | `GET /api/admin/analytics` | `features/admin/api/real.ts` |
| System health | `GET /api/super-admin/health` | `features/super-admin/api/real.ts` |
| Public issues | `GET /api/public/issues` | `features/public/api/real.ts` |
| Public statistics | `GET /api/public/statistics` | `features/public/api/real.ts` |

---

## Known Limitations (Phase 01)

- No authentication or session management. Role selection is a dev-only widget.
- No real-time updates. Data refreshes only on page load or manual refetch.
- Mobile sidebar not fully responsive — sidebar always visible in Phase 01.
- SLACountdown is display-only; no live countdown timer (use `setInterval` in parent in Phase 02).
- DataTable has no server-side pagination. All fixture data loads in one page.
- Real API adapters throw immediately — switching `VITE_DASHBOARD_API_MODE=real` will show error states for all dashboard pages until Piyush's backend is integrated.

---

## Phase 02 Readiness

All infrastructure is in place to implement Phase 02 features:

- API contracts defined and versioned in each `api/contracts.ts`
- Mock fixtures cover the data shape; real adapters ready to be filled in
- PlannedFeature placeholders mark every Phase 02 screen
- Shared component library covers the UI primitives needed for Kanban boards, evidence upload workflows, map hotspots, escalation tables, and audit logs
- DevRoleContext ready to be replaced with real session context from Arjan's auth flow


---

## Phase 01 verification record (final)

Verified on branch `feature/shweta` after applying review fixes:

- `npx tsc --noEmit` — exit 0.
- `npx eslint src tests` — exit 0.
- `npx vitest run` — 5 test files, 23 tests, all passing.
- `npx vite build` — production build succeeded.

Review fixes applied after the first semantic review:

- `DashboardLayout` no longer takes a dead `role` prop; role is sourced exclusively from `useCurrentRole()` (`DevRoleContext`), which is forced to `PUBLIC` in production builds and in real API mode.
- Citizen route test now asserts the exact rendered string `Awaiting implementation.` rather than a substring coincidence.
- Super Admin `StatusBadge` test now asserts the visible label text (e.g. `IN PROGRESS`, `EVIDENCE REVIEW`) for each work-order status variant.
- `frontend/package-lock.json` is byte-identical to `main` in the committed state — no lockfile change is included.
- Shweta-owned source files were formatted with Prettier.

Known limitation: `npm run lint` runs `prettier --check src tests`, which still fails on pre-existing files owned by other developers (`src/features/citizen/routes.tsx`, `src/shared/components/Pending.tsx`, `src/shared/api/client.ts`) that were not formatted on `main` either. Those files were intentionally left untouched per ownership boundaries; formatting them is a cross-owner change requiring Arjan's or shared approval.


---

## Phase 02 — Department workspace (Shweta, feature/shweta)

### Functionality
- **Work Orders page** (`/department/work-orders`) is now an operational Kanban board with the five work-order columns (READY, BLOCKED, IN_PROGRESS, EVIDENCE_REVIEW, COMPLETED), a Kanban/table view toggle, and filters for search (ID/title), status, priority, category, assigned officer, SLA risk and overdue-only. Cards open `/department/work-orders/:id`. No drag-and-drop; all transitions remain governed by backend-supplied `allowedActions`.
- **Work-order detail page** is a full operational workspace: grievance summary (authorized redaction, attachments metadata), AI decision panel (recommendation vs executed decision, confidence labeled "not guaranteed accuracy", policy rules, duplicate outcome), historical RAG panel (retrieval-similarity labeling, expandable `<details>` cards, explicit empty state), municipal RAG panel (synthetic citations, AI suggestion shown separately), resolution plan (per-step status distinguishing proposed/approved/dispatched/in-progress/completed/failed), dependency panel (prerequisites/dependents with blocking reasons and parallel tasks), SLA details panel (original submission date preserved, predicted risk separate from actual breach, previous deadlines, escalation history, backend effective time), incident panel (grouped complaints vs linked work orders), transfer history and an activity timeline distinguishing AI_SYSTEM from human actors.
- **Simulated actions** (mock mode only, every result labeled `[Simulated]`): start work (with NOT_PERMITTED / BLOCKED-dependency / deterministic BACKEND_ERROR rejections), progress update (validated transitions + required note; completion never closes the grievance), transfer (validated destination/reason; seeded A → B → A loop rejection for WO-002), human-review request (queues an item; rejecting an AI recommendation never rejects the grievance). Evidence submission renders an explicit planned-for-Phase-04 state. Real-mode adapters throw pending-contract errors for every endpoint and never fall back to mock data.
- **Department dashboard** adds evidence-review, grievance-count and incident-count metrics (kept separate from work-order counts) plus sections for urgent work, upcoming deadlines, recently assigned work, blocked dependencies and a pending-review link to the queue.
- **Human Review Queue** (`/department/review`) lists reason-coded review items (low confidence, reopened dispute, restricted sensitive evidence, and mock-generated items) with permission-aware action buttons; restricted items and unauthorized roles see no action buttons.

### Mock scenarios
A WO-001 water leakage with RAG evidence + plan; B incident INC-001 grouping three grievances; C parallel water/electricity work with road restoration blocked on WO-001; D WO-003 predicted AT_RISK without breach; E WO-001 overdue with escalation history and updated deadline; F transfer-loop rejection (WO-002); G low-confidence review (WO-004); H reopened grievance (WO-005); I sensitive grievance with redacted content (WO-006); J missing RAG evidence and unknown metrics (WO-007); K simulated mutation failure (start WO-008); L empty filter results exercise empty states.

### API contracts (frontend-side; pending Piyush)
Proposed endpoints the real adapter awaits: `GET /api/department/work-orders`, `GET /api/work-orders/{id}`, `GET /api/grievances/{id}`, `GET /api/incidents/{id}`, `GET /api/grievances/history`, `PATCH /api/work-orders/{id}/status`, `POST /api/work-orders/{id}/transfer`, `GET /api/categories`, `GET /api/departments`, plus a proposed department review-queue endpoint. All throw explicit pending-contract errors in real mode.

### Security limitations
Mock mutations are simulated only; frontend SLA displays never compute deadlines or trigger escalations; sensitive grievance text/attachments stay undefined in fixtures and render a restriction notice; public/private data separation from Phase 01 is unchanged; review actions require an authorized role and remain backend-authorized in production.

### Phase 02 verification record
- `npx tsc --noEmit` — exit 0.
- `npx eslint src tests` — exit 0.
- `npx vitest run` — 6 test files, 42/42 tests passed (23 Phase 01 + 19 Phase 02).
- `npx vite build` — production build succeeded.


---

## Phase 03 — Admin governance workspace (Shweta, feature/shweta)

### Functionality and routes
- **`/admin` — analytics dashboard:** metrics with scope/unit/denominator notes (total grievances, distinct incidents, open, pending, resolved, closed, reopened, human-review, escalated, predicted SLA risk, actual breaches, average valid resolution duration with unknown handling, SLA compliance with an explicit denominator note, resolution-reported-awaiting-confirmation kept separate from closed). Filters (date range, department, category, priority, grievance status, clear-all) drive metrics, tables and charts from one dataset. Visualizations are dependency-free accessible SVG bars with table alternatives: department workload/comparison (sortable), category distribution, status distribution, registration/closure trend, at-risk versus overdue, plus an advisory bottleneck panel with uncertainty notes. Cross-department case drill-down is explicitly unavailable pending a backend permission contract.
- **`/admin/reviews` — central review management:** reason-coded queue (sensitive, identity-hiding, low confidence, uncertain classification/routing/duplicates, evidence review, transfer loop, silent citizen, reopened, missed SLA, senior intervention). Restricted items render redacted with no actions; unauthorized roles see no action buttons; consequential actions require explicit confirmation in a dialog; rejecting an AI proposal never rejects the grievance; refetch happens after successful decisions.
- **`/admin/policies` — policy management:** active policy card (version, effective timestamp, checksum, category count); category master table with search and dynamic intake field definitions (schema-driven, so V2–V4 fields render without frontend changes); upload records file metadata only with a remove/replace action; a separate Validate action returns schema errors (missing fields, duplicate categories, invalid SLA values), unknown department/category references and warnings; failed validation preserves the active policy and cannot be applied; a valid validation yields an old→new change preview (added/removed/modified categories, department, SLA, priority, safety-rule, auto-resolution and field changes) plus backend-style impact counts (open grievances, incidents, work orders, reassignments, recalculated baseline deadlines, cases needing information or human review); an explicit apply dialog requires the preview reference, locks while pending and reports success/no-op/stale/partial reconciliation outcomes; after application the category master and dynamic fields reflect policy-v2 on refetch without a restart; history lists versions with actor, checksum, affected/reassignment/SLA-recalculation counts and reconciliation records preserving grievance IDs, original submission dates and deadline histories. Rollback is intentionally absent (no backend contract).
- **`/admin/sla-config`:** category-level initial SLA plus supervisor and senior officer escalation durations with unit, effective timestamp, scope, policy version, actor and history; positive-number client validation with a shared ConfirmDialog; the effect on existing versus future cases is shown as pending the backend contract rather than assumed.
- **`/admin/escalations`:** queue filter across predicted risk, actual breach, supervisor, senior officer, urgent silent citizen, reopened dispute and mandatory human intervention; records expose grievance/work-order references, department, previous→current ownership, escalation level, original submission date, baseline/previous/current deadlines, effective system time, reason, trigger reference and processed timestamp; duplicate triggers display the backend no-op replay note; senior-level breaches show the mandatory human-intervention state; no escalation is ever triggered from the frontend.
- **`/admin/hotspots`:** map/table toggle with filters (category, department, locality, recurrence severity). The map is an accessible SVG broad-locality cluster grid using synthetic ward cells — no tile provider, no private coordinates, sensitive locations never plotted — and the table view is the always-available fallback carrying the full data. Hotspot detail distinguishes duplicate reports (10 complaints → 1 incident) from independent recurrences (a second incident 28 days after repair), lists historical incident dates, previous repairs, authorized grievance references, and renders the root-cause hypothesis, supporting evidence, uncertainty and an admin-approval-gated preventive recommendation labeled advisory.

### Policy update workflow and mock file format
Upload (metadata only) → separate Validate (`payloadKind` discriminator: `valid-v2`, `invalid-schema`, `unknown-department`; real mode sends the actual file to the backend) → change + impact preview → explicit Apply → refetched active policy, category master, dynamic fields and history with reconciliation. The mock importer format is a demonstration discriminator, not an assumed official V2–V4 format; the backend owns parsing and interpretation, and no uploaded content is executed in the frontend.

### Simulated administrative actions (all labeled `[Simulated]`)
Review decisions (permission-checked, backend-error scenario on REV-A5), policy application (stale/no-op handling), SLA configuration updates. Real adapters throw pending-contract errors naming each proposed endpoint and never fall back to mock data. Mock admin and department stores are isolated; real mode has a single backend source of truth.

### GIS setup and attribution
No map dependency was installed: Leaflet was deliberately skipped (React 19 compatibility risk, plus the lockfile is a coordinated shared file). `HotspotMap` renders an inline SVG cluster map with `role="img"` labels and a table fallback, so no tile provider, attribution obligation or paid API credential is involved. Swapping in Leaflet later only affects `HotspotMap`/`HotspotsPage`.

### Mock scenarios
A department comparison dataset; B workload/blocked bottleneck; C low-confidence review; D sensitive/identity-hiding redacted review; E valid v1→v2 policy; F invalid schema; G unknown department reference; H newly required `affected_households` field; I SLA 7→5 days and Drainage→Sanitation reassignment; J repeat-apply no-op; K stale-preview rejection; L supervisor escalation with new deadline; M senior breach requiring human intervention; N ten duplicate complaints grouped to one incident; O two independent post-repair recurrences; P tile-unavailable fallback; Q review mutation BACKEND_ERROR; R empty hotspot/analytics filter results.

### Pending backend contracts
`GET /api/admin/analytics`, `GET /api/admin/hotspots`, `GET /api/categories`, `GET /api/departments`, `POST /api/admin/policies/validate`, `POST /api/admin/policies/apply`, plus proposed: `GET /api/admin/reviews`, `POST /api/admin/reviews/{id}/decision`, `GET /api/admin/policies/active`, `GET /api/admin/policies/history`, `GET/PATCH /api/admin/sla-config`, `GET /api/admin/escalations`, `GET /api/admin/hotspots/{id}`. Only `GET /api/health` exists in the backend OpenAPI today.

### Security limitations and known gaps
Frontend permission checks are UX-only; restricted review content stays redacted in fixtures and UI; hotspot root causes are advisory hypotheses; SLA configuration effect on existing cases is pending; mock policy application mutates only the in-memory admin store and resets on reload; rollback is unsupported.

### Phase 03 verification record
- `npx tsc --noEmit` — exit 0.
- `npx eslint src tests` — exit 0.
- `npx vitest run` — 7 test files, 58/58 tests passed (42 Phase 01–02 preserved, 16 Phase 03 added), 0 failed.
- `npx vite build` — production build succeeded.
- Protected paths (`frontend/src/features/citizen`, department, super-admin, public features, backend, contracts, package.json, lockfile, configs) unchanged versus commit `633cf06`.
