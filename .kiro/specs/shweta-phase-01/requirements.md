# Requirements — Shweta Phase 01: Dashboard Foundation

**Feature:** Modular frontend dashboard foundation  
**Owner:** Shweta Kidile  
**Phase:** 01

---

## Feature Requirements

### FR-01 — Routing foundation
The system SHALL provide working routes for all four application areas: Department Dashboard, Admin Dashboard, Super Admin Dashboard, and Public Transparency Website.

### FR-02 — Layout and navigation
Each dashboard area SHALL have a persistent sidebar with section-specific navigation links. The public site SHALL have a top navigation bar.

### FR-03 — Mock data mode
All dashboard pages SHALL render with synthetic fixture data when `VITE_DASHBOARD_API_MODE` is not set to `real`.

### FR-04 — Real API readiness
Each feature SHALL provide a typed real adapter stub so integration with Piyush's backend requires only filling in the HTTP calls without changing the calling code.

### FR-05 — Shared component library
Reusable UI components SHALL be available for: metric cards, status badges, priority badges, data tables, filter bars, loading/empty/error states, confirm dialogs, SLA countdown, event timeline, and page headers.

### FR-06 — Public transparency
The public site SHALL display anonymised, aggregated civic issue data with no PII fields.

### FR-07 — Demo mode indicator
When running in mock mode, a yellow banner SHALL be displayed on all dashboard pages to indicate that demonstration data is in use.

### FR-08 — Developer role selector
In development/mock mode, a floating role selector SHALL allow preview of different user roles without authentication.

---

## User Stories

**US-01 (Department Officer):** As a department officer, I want to see a dashboard of my assigned work orders with priority and SLA status so I can prioritise my work day.

**US-02 (Department Officer):** As a department officer, I want to click on a work order and see its details and history so I understand the full context.

**US-03 (Admin):** As an admin, I want to see aggregate grievance analytics across all departments so I can identify bottlenecks.

**US-04 (Super Admin):** As a super admin, I want to see the health status of all infrastructure components and AI agents so I can detect issues early.

**US-05 (Public):** As a citizen, I want to view anonymised civic issue data on the transparency page so I can hold my local government accountable.

**US-06 (Developer):** As a developer, I want to switch between roles using a dev widget so I can test each dashboard without an auth flow.

---

## Acceptance Criteria

**AC-01:** Navigating to `/department` renders a page containing the text "Department" within 2 seconds of load in development mode.

**AC-02:** Navigating to `/admin` renders a page containing the text "Admin".

**AC-03:** Navigating to `/super-admin` renders a page containing the text "System Health".

**AC-04:** Navigating to `/` renders a page containing both "HackFusion" and "Grievance".

**AC-05:** Navigating to `/transparency` renders a page containing the text "Transparency".

**AC-06:** Navigating to `/citizen` renders "Awaiting implementation" (Arjan's placeholder, not modified).

**AC-07:** Navigating to a non-existent path renders a 404 page containing "not found" or "404".

**AC-08:** `npx tsc --noEmit` exits 0 with no errors.

**AC-09:** `npx eslint src tests` exits 0 with no errors.

**AC-10:** `npx vitest run` passes all tests (23 tests across 5 test files).

**AC-11:** `npx vite build --mode development` completes without error.

**AC-12:** No PublicIssue fixture contains fields: citizenId, citizenName, phone, email, grievanceId, incidentId, exactLat, exactLng.

**AC-13:** MetricCard renders "—" (em dash U+2014) when value is undefined or null.

**AC-14:** DataTable renders "No items found." when data array is empty.

**AC-15:** StatusBadge renders "UNKNOWN" for an unrecognised status string.

---

## Accessibility Requirements

- All interactive elements have accessible labels.
- Navigation landmarks use `<nav>`, `<main>`, `<header>`, `<footer>`.
- Tables use `<th scope="col">` for column headers.
- Loading states have `role="status"` and `aria-label="Loading"`.
- Error states have `role="alert"`.
- Modal dialogs have `role="dialog"`, `aria-modal="true"`, and focus management.
- Keyboard navigation works for sidebar links (standard `<a>` elements).

---

## Security Requirements

- No PII in public-facing fixtures or pages.
- No citizen identifiers, phone numbers, email addresses, coordinates, or grievance IDs in PublicIssue data.
- No secrets in source code.
- Real adapter stubs throw errors rather than silently failing or exposing internal state.

---

## Integration Boundaries

**Shweta → Piyush:** Backend API endpoints listed in `docs/dashboards.md`. Real adapters ready to be filled in.

**Shweta → Arjan:** `DevRoleContext` provides `useCurrentRole()`. Arjan's auth flow should replace `DevRoleProvider` with a real session-based provider in Phase 02. The context interface (`DevRole` type, `useCurrentRole()` hook) is the agreed boundary.

**Arjan's citizen routes:** `features/citizen/routes.tsx` and `features/citizen/` are not modified.

---

## Out of Scope (Phase 01)

- Real authentication and session management
- Route-level access guards
- Live countdown timers
- Kanban board and evidence workflow
- Policy management UI
- Geographic hotspot maps
- Escalation management UI
- SLA configuration UI
- Audit log viewer
- Demo clock controls
- Push notifications
- Offline support
- Internationalisation (i18n)
- Server-side pagination
- Export/download features
