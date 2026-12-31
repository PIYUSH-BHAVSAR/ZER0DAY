# Phase 05 Design — Super Admin Observability and Demo Clock (concise)

Extends `frontend/src/features/super-admin/` only. Phase 01–04 patterns reused throughout.

## Structure
- `api/contracts.ts` — expands with all Phase 05 types. `SuperAdminApi` gains 12 new read methods and `advanceDemoClock`.
- `fixtures/` — `superadmin.fixtures.ts` retains Phase 01 exports (3 existing tests pass unchanged) and adds `mockAgentExecutions`, `mockTokenUsage`, `mockCostRecords`, `mockCommunicationUsage`, `mockSchedulerStatus`, `mockJobExecutions`, `mockToolExecutions`, `mockNotificationDeliveries`, `mockAuditEvents`, `mockSecurityEvents`, `mockSafeConfiguration`, `mockObservabilityIntegration`, `mockDemoClockState`, `mockDemoClockHistory`.
- `api/mock.ts` — in-memory clock store: `effectiveNow` starts at `"2026-12-15T07:00:00Z"`, `advancementHistory: []`, `processedTriggers: Set<string>`; `advanceDemoClock` validates demoEnabled, advances effective time, calls `buildEscalationResult()`, prevents duplicate triggers via processed-trigger set, appends to history; `resetMockSuperAdminStore()` restores.
- `api/real.ts` — pending-contract rejections for all endpoints.
- `hooks/useSuperAdminData.ts` — async hooks for all reads (Phase 02–03 pattern).
- Components (19): `health/` (SystemHealthOverview, ServiceHealthCard, ConfigurationOverview), `observability/` (AgentMetricsPanel, AgentExecutionTable, AgentTraceDetail, TokenUsageChart, CostBreakdown, CommunicationUsage), `jobs/` (SchedulerStatus, JobExecutionTable, JobExecutionDetail, ToolExecutionTable, NotificationDeliveryTable), `audit/` (AuditLogTable, AuditFilters, SecurityEvents, AuditEventDetail), `demo/` (DemoClockCard, AdvanceClockDialog, EscalationResultTable, DemoClockHistory, DemoModeNotice).
- Pages: 4 stubs replaced + SuperAdminDashboard extended.

## Key decisions
- Charts: same accessible SVG bars from Phase 03 — no new library.
- Token/cost: `classifiedCost` discriminated union (`actual | estimated | unknown | zero`) prevents fabricating actual from estimated.
- Currency: cost records include `currency`; never combined across different currencies.
- Demo clock guard: `advanceButtons` rendered only when `demoEnabled === true`; AdvanceClockDialog previews proposed time explicitly labeled.
- Duplicate trigger: processed trigger refs stored in a `Set`; replaying returns `{ simulated: true, noop: true }` without mutating state.
- Escalation demo script: WO-001/GRV-101 is the named grievance; original submission date `2026-12-01T05:30:00Z` is preserved across all advancement results; +1 day → officer→supervisor; replay → no-op; +3 days → supervisor→senior; senior stays HUMAN_INTERVENTION_REQUIRED.
- Security events: sanitized description only, never raw payload or citizen data, suspicious ≠ fraud.
- Masked config: boolean `configured` per provider; no keys, passwords or tokens.
- Cross-feature sync: explicitly documented as not implemented; department/admin mock stores remain isolated.
