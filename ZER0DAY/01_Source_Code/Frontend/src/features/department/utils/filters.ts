import type {
  WorkOrderFilters,
  WorkOrderStatus,
  WorkOrderSummary,
} from "../api/contracts";

export const KANBAN_COLUMN_ORDER: WorkOrderStatus[] = [
  "READY",
  "BLOCKED",
  "IN_PROGRESS",
  "EVIDENCE_REVIEW",
  "COMPLETED",
];

/** Pure filter — safe for pages, adapters and tests. */
export function applyWorkOrderFilters(
  workOrders: WorkOrderSummary[],
  filters: WorkOrderFilters,
): WorkOrderSummary[] {
  const term = (filters.search ?? "").trim().toLowerCase();
  return workOrders.filter((wo) => {
    if (filters.status && wo.status !== filters.status) return false;
    if (filters.priority && wo.priority !== filters.priority) return false;
    if (filters.category && wo.category !== filters.category) return false;
    if (filters.officer && (wo.ownerName ?? "") !== filters.officer)
      return false;
    if (filters.slaRisk && wo.slaRisk !== filters.slaRisk) return false;
    if (filters.overdueOnly && wo.slaRisk !== "OVERDUE") return false;
    if (term) {
      const haystack = `${wo.id} ${wo.title}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });
}

export function groupWorkOrdersByStatus(
  workOrders: WorkOrderSummary[],
): Record<WorkOrderStatus, WorkOrderSummary[]> {
  const grouped: Record<WorkOrderStatus, WorkOrderSummary[]> = {
    READY: [],
    BLOCKED: [],
    IN_PROGRESS: [],
    EVIDENCE_REVIEW: [],
    COMPLETED: [],
  };
  for (const wo of workOrders) {
    grouped[wo.status].push(wo);
  }
  return grouped;
}
