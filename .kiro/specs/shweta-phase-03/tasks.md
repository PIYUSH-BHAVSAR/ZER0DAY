# Phase 03 Tasks — Admin Governance Workspace

- [x] T-01 Extend admin contracts with analytics/review/policy/SLA/escalation/hotspot types.
- [x] T-02 Add pure analytics/hotspot filter helpers (`utils/analytics.ts`).
- [x] T-03 Extend fixtures with dataset-driven analytics, policy payloads (E–G, H, I), review queue, escalation queue, hotspots/recurrence (N, O) and fallback flags (P).
- [x] T-04 Rewrite mock adapter with in-memory store, policy validate/apply (stale K, no-op J), review decisions (Q), SLA config updates, reset helper.
- [x] T-05 Extend real adapter with pending-contract rejections for all proposed endpoints.
- [x] T-06 Add `hooks/useAdminData.ts` async hooks.
- [x] T-07 Build analytics components (filters, metrics, department comparison, category distribution, status trend, bottleneck panel).
- [x] T-08 Build review components (queue, detail, action dialog).
- [x] T-09 Build policy components (category master, active policy card, upload, validation result, change preview, apply dialog, history).
- [x] T-10 Build escalation components (queue, detail, SLA configuration form).
- [x] T-11 Build hotspot components (SVG map, table fallback, detail, recurrence trend).
- [x] T-12 Extend AdminDashboard and replace the five placeholder pages with functional workspaces.
- [x] T-13 Add `tests/adminPhase03.test.tsx` covering analytics filtering, denominators, unknown metrics, permissions/redaction, policy invalid/no-op/stale flows, dynamic fields, submission-date preservation, SLA validation, risk vs breach, senior intervention, duplicate vs recurrence, hotspot filtering/map fallback, mock labeling, real rejection, route regression.
- [x] T-14 Run tsc/eslint/vitest/vite build — all exit 0 (prior 42 tests preserved).
- [x] T-15 Update `docs/dashboards.md` Phase 03 section.
