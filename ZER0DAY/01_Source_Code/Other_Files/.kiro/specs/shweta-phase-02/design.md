# Phase 02 Design — Department Workspace (concise)

Extends `frontend/src/features/department/` only; shared Phase 01 components are reused, not modified.

## Structure
- `api/contracts.ts` — adds `WorkOrderDetail`, `GrievanceDetail`, `AIDecision`, `HistoricalRAGEvidence`, `MunicipalRAGEvidence`, `ResolutionPlanStep`, `WorkOrderDependency`, `SLADetails`, `EscalationEvent`, `TransferEvent`, `IncidentSummary`, `ActivityEvent`, `HumanReviewItem`, `WorkOrderAction`, `ActionResult`, `DepartmentDirectoryItem`, request types, and extended `DepartmentOverview`/`WorkOrderFilters`/`DepartmentApi`.
- `utils/filters.ts` — pure `applyWorkOrderFilters` and `groupWorkOrdersByStatus` shared by the page, mock adapter and tests (no circular imports).
- `fixtures/department.fixtures.ts` — keeps Phase 01 exports; adds `mockWorkOrderDetails` (per-ID detail records), `mockDepartments`, `mockReviewItems`, and extended overview fields.
- `api/mock.ts` — deep-copied in-memory store; read methods return copies; mutation methods validate permissions/status/reasons, simulate outcomes (`simulated: true`), update store + activity log; `resetMockDepartmentStore()` restores fixtures.
- `api/real.ts` — every new method throws `… pending backend contract` errors; no mock fallback.
- `components/kanban/{KanbanBoard,KanbanColumn,WorkOrderCard}.tsx`, `components/details/*` (9 panels), `components/actions/{WorkOrderActions,TransferDialog,ProgressUpdateDialog}.tsx`, `components/review/HumanReviewCard.tsx`.
- Pages: `WorkOrdersPage` (Kanban + toggle + filters), `WorkOrderDetailPage` (fetches detail via adapter), `DepartmentDashboard` (extended sections), `DepartmentReviewPage` (queue). Routes unchanged.

## Key decisions
- AI vs executed: `AIDecision.accepted` distinguishes recommendation from executed decision; panels label confidence as "not guaranteed accuracy".
- SLA: `SLADetails.breached` is the actual-breach flag, independent of `slaRisk`; frontend never computes deadlines; `effectiveNow` comes from the adapter for demo-clock compatibility.
- Expandable RAG cards use native `<details>/<summary>` so SSR tests render content without JS.
- Transfers: mock loop rejection reuses transfer history (destination equals the department the item returned from). Fixtures seed WO-002 with Water Supply → Roads history so transferring back to dept-001 is rejected.
- Review permissions: `useCurrentRole()`; only DEPARTMENT_OFFICER (dev default) sees action buttons; PUBLIC sees none. Restricted items never render actions.

## Fixture scenarios (A–L)
A: WO-001 water leakage — historical RAG (2 cases) + municipal RAG (2 citations) + 4-step resolution plan; overdue SLA with escalation history and updated deadline (also E). B: incident INC-001 grouping 3 grievance refs, linked WO-003/WO-005. C: WO-002 road restoration blocked on WO-001 (water) while WO-003 electricity runs in parallel; WO-001 lists dependent WO-002. D: WO-003 AT_RISK predicted, breached=false. F: WO-002 transfer-loop history; mock transfer to dept-001 rejected. G: review item REV-001 low-confidence AI decision (WO-004). H: WO-005 grievance REOPENED + review item REV-002. I: WO-006 sensitive grievance — redacted summary, no citizen fields, restricted review item REV-003. J: WO-007 empty RAG arrays, unknown confidence/metrics. K: mock `startWorkOrder("WO-008")` fails with simulated backend error. L: filters yielding zero items exercise empty states.

## Testing
New `tests/departmentPhase02.test.tsx` covers grouping, filtering, panels (rendered via `renderToStaticMarkup`), sensitive redaction, mock mutations (async), loop rejection, real-adapter rejection, review permissions. Phase 01 tests and `tests/routes.test.tsx` remain untouched and must pass unchanged.
