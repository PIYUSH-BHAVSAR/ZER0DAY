import type { WorkOrderSummary } from "../../api/contracts";
import { StatusBadge } from "../../../../shared/components/dashboard/common/StatusBadge";
import { PriorityBadge } from "../../../../shared/components/dashboard/common/PriorityBadge";
import { SLACountdown } from "../../../../shared/components/dashboard/common/SLACountdown";

interface WorkOrderCardProps {
  workOrder: WorkOrderSummary;
  onOpen: (id: string) => void;
}

export function WorkOrderCard({ workOrder, onOpen }: WorkOrderCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(workOrder.id)}
      aria-label={`Open work order ${workOrder.id}: ${workOrder.title}`}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.375rem",
        width: "100%",
        textAlign: "left",
        padding: "0.75rem",
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "0.5rem",
        cursor: "pointer",
        fontSize: "0.8125rem",
        color: "var(--color-text-primary)",
      }}
    >
      <span style={{ fontWeight: 700 }}>{workOrder.id}</span>
      <span>{workOrder.title}</span>
      <span style={{ color: "var(--color-text-secondary)" }}>
        {workOrder.category}
        {workOrder.broadLocation ? ` · ${workOrder.broadLocation}` : ""}
      </span>
      <span style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <PriorityBadge priority={workOrder.priority} />
        <StatusBadge type="work-order" status={workOrder.status} />
      </span>
      <span style={{ color: "var(--color-text-secondary)" }}>
        Officer: {workOrder.ownerName ?? "Unassigned"}
      </span>
      <SLACountdown
        deadlineAt={workOrder.deadlineAt}
        slaRisk={workOrder.slaRisk}
      />
      {workOrder.dependencyIds.length > 0 && (
        <span style={{ color: "var(--color-text-secondary)" }}>
          {workOrder.dependencyIds.length} prerequisite work order(s)
        </span>
      )}
      {workOrder.incidentId && (
        <span style={{ color: "var(--color-text-secondary)" }}>
          Part of incident {workOrder.incidentId}
        </span>
      )}
    </button>
  );
}
