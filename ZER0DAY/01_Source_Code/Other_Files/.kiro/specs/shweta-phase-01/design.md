# Design — Shweta Phase 01: Dashboard Foundation

---

## Frontend Architecture

The frontend is a React 19 + TypeScript + Vite + Tailwind CSS single-page application using React Router v7. All new code is feature-scoped and self-contained.

### Key architectural decisions

**D1 — SSR-safe components for tests.** All components use `renderToStaticMarkup`-compatible patterns. `useEffect` data fetches render the loading state during static render; page titles are always visible even in loading state. `SLACountdown` is pure render (no `setInterval`).

**D2 — Generic DataTable in .tsx.** `DataTable<T extends object>` works without the trailing-comma workaround because `T extends object` resolves the JSX ambiguity. TypeScript in Bundler resolution mode handles this correctly.

**D3 — API mode selection.** `VITE_DASHBOARD_API_MODE === 'real'` selects the real adapter; anything else (including undefined) selects mock. This is a build-time branch that keeps both adapter trees importable without side effects.

**D4 — DevRoleContext disabled in real/prod mode.** In production (`import.meta.env.PROD`) or real API mode, `DevRoleProvider` renders only the PUBLIC role and no UI widget. The context default value is `{ role: 'PUBLIC' }` so SSR tests receive a safe default without rendering the provider at all.

**D5 — No lucide-react.** Not installed. All icons are Unicode characters or inline SVG literals.

**D6 — DashboardLayout receives section prop.** The layout selects nav items from a static config object using the `section` prop. `useCurrentRole()` is called inside the layout, not threaded through routes.

**D7 — React Router v7 nested routes.** Layout routes use `children` array pattern. `DashboardLayout` renders `<Outlet />`. Sub-routes use `index: true` for the default tab.

**D8 — Minimal App.tsx change.** `App.tsx` now uses `useRoutes(routes)` directly — the previous debug nav bar was removed. This is acceptable for Phase 01; the debug nav is not needed once real pages exist.

---

## Routing Architecture

```
/                       → PublicLayout > LandingPage
/transparency           → PublicLayout > TransparencyPage
/public/issues          → PublicLayout > PublicIssuesPage
/citizen                → Pending (Arjan)
/department             → DashboardLayout(department) > DepartmentDashboard [index]
/department/work-orders → DashboardLayout(department) > WorkOrdersPage
/department/work-orders/:id → DashboardLayout(department) > WorkOrderDetailPage
/department/review      → DashboardLayout(department) > DepartmentReviewPage
/admin                  → DashboardLayout(admin) > AdminDashboard [index]
/admin/reviews          → DashboardLayout(admin) > ReviewsPage
/admin/policies         → DashboardLayout(admin) > PoliciesPage
/admin/hotspots         → DashboardLayout(admin) > HotspotsPage
/admin/escalations      → DashboardLayout(admin) > EscalationsPage
/admin/sla-config       → DashboardLayout(admin) > SLAConfigPage
/super-admin            → DashboardLayout(super-admin) > SuperAdminDashboard [index]
/super-admin/observability → DashboardLayout(super-admin) > ObservabilityPage
/super-admin/jobs       → DashboardLayout(super-admin) > JobsPage
/super-admin/audit-logs → DashboardLayout(super-admin) > AuditLogsPage
/super-admin/demo-clock → DashboardLayout(super-admin) > DemoClockPage
*                       → NotFoundPage
```

---

## Component Hierarchy

```
App
├── PublicLayout (wraps public pages)
│   ├── header > nav (NavLink × 3) + "File Complaint" button
│   ├── main > {children}
│   └── footer
├── DashboardLayout (wraps department/admin/super-admin)
│   ├── DemoModeBanner
│   ├── DashboardSidebar (NavLink × n)
│   ├── DashboardHeader (title + role badge)
│   └── main > <Outlet />
└── NotFoundPage (standalone)
```

---

## Shared Component List

| Component | Location | Purpose |
|-----------|----------|---------|
| DashboardLayout | shared/components/dashboard/layout/ | Sidebar + header + outlet |
| DashboardSidebar | shared/components/dashboard/layout/ | Collapsible nav |
| DashboardHeader | shared/components/dashboard/layout/ | Title + role badge |
| MobileNav | shared/components/dashboard/layout/ | Hamburger drawer |
| MetricCard | shared/components/dashboard/common/ | KPI tile |
| StatusBadge | shared/components/dashboard/common/ | Status pill |
| PriorityBadge | shared/components/dashboard/common/ | Priority pill |
| PageHeader | shared/components/dashboard/common/ | H1 + back link |
| SectionCard | shared/components/dashboard/common/ | Titled card |
| DataTable | shared/components/dashboard/common/ | Generic typed table |
| FilterBar | shared/components/dashboard/common/ | Controlled filters |
| LoadingState | shared/components/dashboard/common/ | Spinner |
| EmptyState | shared/components/dashboard/common/ | Empty message |
| ErrorState | shared/components/dashboard/common/ | Error + retry |
| ConfirmDialog | shared/components/dashboard/common/ | Modal confirm |
| DemoModeBanner | shared/components/dashboard/common/ | Mock mode warning |
| SLACountdown | shared/components/dashboard/common/ | Deadline display |
| EventTimeline | shared/components/dashboard/common/ | Vertical timeline |
| PlannedFeature | shared/components/dashboard/common/ | Phase placeholder |

---

## Mock API Architecture

Each feature has three adapter files:

- `api/mock.ts` — returns fixture data after a 400ms `setTimeout` delay, simulating network latency
- `api/real.ts` — throws "not implemented" for all methods; ready to be filled in by Piyush's backend integration
- `api/index.ts` — selects the adapter based on `VITE_DASHBOARD_API_MODE`

Fixtures are in `fixtures/*.fixtures.ts` and import from the feature's own contracts. No fixture contains PII.

---

## Real API Migration Strategy

To switch a feature to real mode:

1. Set `VITE_DASHBOARD_API_MODE=real` in `frontend/.env`
2. Fill in the `api/real.ts` methods with actual `fetch` calls to Piyush's endpoints
3. Map the backend snake_case response to the frontend camelCase contract types
4. Remove the "not implemented" throws as each endpoint is confirmed

The calling code (hooks and pages) requires no changes — the adapter interface is the boundary.

---

## Authentication Integration Strategy

Phase 01 uses `DevRoleContext` with a floating selector widget. Phase 02 migration:

1. Arjan's auth flow provides a session context with the current user's role
2. Replace `DevRoleProvider` in `main.tsx` with Arjan's `SessionProvider`
3. Replace `useCurrentRole()` with the equivalent hook from Arjan's context
4. The `DevRole` type will be aligned with Arjan's role enum

---

## Error Handling

- All hooks catch errors and expose them as `error: string | null`
- Pages render `<ErrorState>` with optional retry button when `error` is non-null
- Real adapters throw descriptive messages identifying the missing endpoint
- No stack traces are shown to end users

---

## Responsive Design

Phase 01 provides a desktop-first layout. The sidebar is always visible. `MobileNav` exists as a foundation for responsive breakpoints in Phase 02. All metric card grids use `auto-fill` with `minmax` for natural reflow.

---

## Testing Strategy

- Tests use `renderToStaticMarkup` from `react-dom/server` — SSR-compatible, no jsdom, no browser globals
- Fixture validation tests confirm data shape (10 work orders, 5 departments, no PII)
- Component render tests confirm pages don't crash and contain expected text
- Route tests confirm all 20 routes render correct content
- TypeScript strict mode catches type errors at compile time
- ESLint `typescript-eslint/recommended` enforces code quality

---

## Ownership Boundaries

- Shweta creates/modifies only files under `features/department/`, `features/admin/`, `features/super-admin/`, `features/public/`, `shared/` (additive), `app/routes.ts`, `App.tsx`, `main.tsx`
- `features/citizen/` — Arjan, never modified
- `backend/` — Piyush, never modified
- `package.json`, `vite.config.ts`, `tsconfig.json` — not modified in Phase 01
