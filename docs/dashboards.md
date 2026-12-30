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
