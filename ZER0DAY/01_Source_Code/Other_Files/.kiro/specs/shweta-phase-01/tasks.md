# Tasks — Shweta Phase 01: Dashboard Foundation

**Status key:** ✅ Complete | 🔲 Pending

---

## Implementation Checklist

### Foundation

- [x] **T-01** Add CSS custom properties (theme tokens) to `shared/styles/global.css`
  - Criterion: `--color-primary`, `--color-sidebar-bg`, `--color-page-bg` etc. present in CSS
  
- [x] **T-02** Create `shared/utils/format.ts` with `formatISTDateTime`, `formatISTDate`, `timeAgo`
  - Criterion: Functions exported and use `Intl.DateTimeFormat` with `Asia/Kolkata` timezone

- [x] **T-03** Create `shared/auth/DevRoleContext.tsx` with `DevRole`, `DevRoleProvider`, `useCurrentRole`
  - Criterion: Floating selector visible in dev/mock mode; context default is PUBLIC

- [x] **T-04** Update `main.tsx` to wrap app in `DevRoleProvider`
  - Criterion: `DevRoleProvider` wraps `<App />` inside `BrowserRouter`

- [x] **T-05** Update `App.tsx` to use `useRoutes` with centralised route config
  - Criterion: No debug nav bar; `useRoutes(routes)` renders correct pages

### Shared Layout Components

- [x] **T-06** Create `DashboardLayout.tsx` — sidebar + header + outlet + demo banner
  - Criterion: Renders `<Outlet />`, shows DemoModeBanner, uses `useCurrentRole()`

- [x] **T-07** Create `DashboardSidebar.tsx` — collapsible sidebar with NavLink items
  - Criterion: Collapses to initials; active link highlighted; keyboard navigable

- [x] **T-08** Create `DashboardHeader.tsx` — title + role badge + dev indicator
  - Criterion: Shows role badge; dev indicator only in non-prod

- [x] **T-09** Create `MobileNav.tsx` — hamburger drawer
  - Criterion: `role="dialog"` on drawer; button toggles open/closed

### Shared Common Components

- [x] **T-10** Create `MetricCard.tsx`
  - Criterion: Shows "—" for undefined/null; shows skeleton when loading

- [x] **T-11** Create `StatusBadge.tsx`
  - Criterion: All 5 work-order statuses and 10 grievance statuses have colour + label; unknown → "UNKNOWN"

- [x] **T-12** Create `PriorityBadge.tsx`
  - Criterion: URGENT/HIGH/MEDIUM/LOW have distinct colours; unknown → neutral

- [x] **T-13** Create `PageHeader.tsx`
  - Criterion: Shows back link when `backPath` provided; uses `Link` from react-router-dom

- [x] **T-14** Create `SectionCard.tsx`
  - Criterion: Renders titled card with border and children

- [x] **T-15** Create `DataTable.tsx` (generic `T extends object`)
  - Criterion: Renders table with `<th scope="col">`; shows LoadingState/ErrorState/EmptyState; supports `onRowClick`

- [x] **T-16** Create `FilterBar.tsx`
  - Criterion: Fully controlled; "Clear filters" calls onClear; supports search/select/dateRange

- [x] **T-17** Create `LoadingState.tsx`, `EmptyState.tsx`, `ErrorState.tsx`
  - Criterion: LoadingState has `role="status"`; ErrorState has `role="alert"`; EmptyState shows message

- [x] **T-18** Create `ConfirmDialog.tsx`
  - Criterion: `role="dialog"`, `aria-modal="true"`; Escape key closes; focus management via useEffect

- [x] **T-19** Create `DemoModeBanner.tsx`
  - Criterion: Visible when `VITE_DASHBOARD_API_MODE !== 'real'`; hidden in real mode

- [x] **T-20** Create `SLACountdown.tsx` (pure render)
  - Criterion: Shows "Overdue" in red for OVERDUE; "⚠ At risk" in amber for AT_RISK; ISO timestamp in IST otherwise

- [x] **T-21** Create `EventTimeline.tsx`
  - Criterion: Vertical list of events with IST timestamps

- [x] **T-22** Create `PlannedFeature.tsx`
  - Criterion: Shows "{title} — Planned for {phase}. This feature is not yet implemented."

### Department Feature

- [x] **T-23** Create `features/department/api/contracts.ts`
  - Criterion: `WorkOrderSummary`, `DepartmentOverview`, `DepartmentApi` types exported; strict TypeScript

- [x] **T-24** Create `features/department/fixtures/department.fixtures.ts`
  - Criterion: 10 `WorkOrderSummary` items; `mockDepartmentOverview` consistent with fixtures

- [x] **T-25** Create `features/department/api/mock.ts`, `real.ts`, `index.ts`
  - Criterion: Mock returns fixture data; real throws; index selects based on env var

- [x] **T-26** Create `features/department/hooks/useDepartmentOverview.ts`
  - Criterion: Returns `{ data, loading, error, refetch }`; cancels on unmount

- [x] **T-27** Create `DepartmentDashboard.tsx` — 7 MetricCards + DataTable of recent work orders
  - Criterion: Renders "Department" text even in loading state; row click navigates to detail

- [x] **T-28** Create `WorkOrdersPage.tsx` — FilterBar + DataTable
  - Criterion: Renders "Work Orders" text; filters update data display

- [x] **T-29** Create `WorkOrderDetailPage.tsx` — work order fields + timeline + planned feature
  - Criterion: Reads `:id` param; shows PlannedFeature for Phase 02 Kanban

- [x] **T-30** Create `DepartmentReviewPage.tsx` — PlannedFeature placeholder
  - Criterion: Renders "Human Review Queue" text

- [x] **T-31** Create `features/department/routes.tsx` with nested route config
  - Criterion: `/department` path uses DashboardLayout + children routes

### Admin Feature

- [x] **T-32** Create `features/admin/api/contracts.ts`, fixtures, mock, real, index
  - Criterion: 5 departments in fixture; 2 without slaCompliance

- [x] **T-33** Create `features/admin/hooks/useAdminAnalytics.ts`
  
- [x] **T-34** Create `AdminDashboard.tsx` — 8 MetricCards + department performance table
  - Criterion: Renders "Admin" text; slaCompliance undefined renders "—"

- [x] **T-35** Create remaining admin pages (Reviews, Policies, Hotspots, Escalations, SLAConfig)
  - Criterion: All render PlannedFeature for Phase 02

- [x] **T-36** Create `features/admin/routes.tsx`

### Super Admin Feature

- [x] **T-37** Create `features/super-admin/api/contracts.ts`, fixtures, mock, real, index
  - Criterion: Fixture has HEALTHY, DEGRADED, MOCK, UNKNOWN status components

- [x] **T-38** Create `features/super-admin/hooks/useSystemHealth.ts`

- [x] **T-39** Create `SuperAdminDashboard.tsx` — component cards + agent metric cards
  - Criterion: Renders "System Health" text

- [x] **T-40** Create remaining super-admin pages (Observability, Jobs, AuditLogs, DemoClock)

- [x] **T-41** Create `features/super-admin/routes.tsx`

### Public Feature

- [x] **T-42** Create `features/public/api/contracts.ts`, fixtures, mock, real, index
  - Criterion: No PII fields in PublicIssue fixtures; dataScope contains "synthetic" or "demo"

- [x] **T-43** Create `features/public/hooks/usePublicIssues.ts`

- [x] **T-44** Create `PublicLayout.tsx` — header with nav links + "File Complaint" button + footer

- [x] **T-45** Create `LandingPage.tsx` — hero, 3 channels, 5 steps, AI oversight section
  - Criterion: Renders "HackFusion" and "Grievance" text

- [x] **T-46** Create `TransparencyPage.tsx` — statistics MetricCards + public issues DataTable
  - Criterion: Renders "Transparency" text; DemoModeBanner always shown

- [x] **T-47** Create `PublicIssuesPage.tsx` — FilterBar + DataTable
  - Criterion: Renders "Public Issues" text

- [x] **T-48** Create `NotFoundPage.tsx`
  - Criterion: Renders "404" and "not found" text

- [x] **T-49** Create `features/public/routes.tsx` including wildcard `*` route

### Tests

- [x] **T-50** Replace `frontend/tests/routes.test.tsx` with new tests for real pages
  - Criterion: 9 tests pass; `/citizen` still checks for "Awaiting implementation"

- [x] **T-51** Create `features/department/tests/department.test.tsx`
  - Criterion: 5 tests pass including fixture validation and component render

- [x] **T-52** Create `features/admin/tests/admin.test.tsx`
  - Criterion: 3 tests pass

- [x] **T-53** Create `features/super-admin/tests/superadmin.test.tsx`
  - Criterion: 3 tests pass including StatusBadge variants

- [x] **T-54** Create `features/public/tests/public.test.tsx`
  - Criterion: 3 tests pass including PII field check

### Verification

- [x] **T-55** `npx tsc --noEmit` exits 0
- [x] **T-56** `npx eslint src tests` exits 0
- [x] **T-57** `npx vitest run` — all 23 tests pass across 5 test files
- [x] **T-58** `npx vite build --mode development` succeeds

### Documentation

- [x] **T-59** Create/update `docs/dashboards.md`
  - Criterion: Documents all routes, folder structure, ownership boundaries, env vars, startup, test commands, pending APIs, known limitations

- [x] **T-60** Create `.kiro/specs/shweta-phase-01/requirements.md`
- [x] **T-61** Create `.kiro/specs/shweta-phase-01/design.md`
- [x] **T-62** Create `.kiro/specs/shweta-phase-01/tasks.md`

### Commit

- [x] **T-63** Commit all new and modified files on `feature/shweta`
  - Message: `feat(shweta): Phase 01 — dashboard foundation and modular frontend architecture`
  - Do NOT commit `.agents/` directory

---

## Phase 02 Backlog

The following are explicitly deferred to Phase 02:

- Route-level authentication guards
- Real API adapter implementation (pending Piyush's backend)
- Kanban board and evidence upload workflow (Department)
- Policy management UI (Admin)
- Geographic hotspot map (Admin)
- Escalation management (Admin)
- SLA configuration (Admin)
- Observability charts (Super Admin)
- Job scheduler UI (Super Admin)
- Audit log viewer (Super Admin)
- Demo clock controls (Super Admin)
- Live SLA countdown timers
- Server-side pagination
- Mobile-responsive sidebar
- Push notifications
- Offline support


---

## Post-review fixes (second iteration)

- [x] **T-64** Remove dead `role` prop from `DashboardLayout` and all route call sites (department, admin, super-admin).
- [x] **T-65** Strengthen citizen route test to assert the exact rendered string `Awaiting implementation.`.
- [x] **T-66** Strengthen Super Admin `StatusBadge` test to assert visible label text per status variant.
- [x] **T-67** Confirm `frontend/package-lock.json` matches `main` exactly in the committed state (no lockfile change included).
- [x] **T-68** Prettier-format all Shweta-owned/new files; leave other owners' unformatted pre-existing files untouched.
- [x] **T-69** Re-run verification: `tsc --noEmit` exit 0, `eslint src tests` exit 0, `vitest run` 23/23 passing, `vite build` success.
- [x] **T-70** Append Phase 01 verification record to `docs/dashboards.md`.

Note: the review-fix edits are present in the working tree and verified; they have not been committed (no commit/push/merge without explicit request).
