import type { WorkOrderStatus, WorkOrderSummary } from "../../api/contracts";
import { WorkOrderCard } from "./WorkOrderCard";

interface KanbanColumnProps {
  status: WorkOrderStatus;
  workOrders: WorkOrderSummary[];
  onOpen: (id: string) => void;
}

export function KanbanColumn({
  status,
  workOrders,
  onOpen,
}: KanbanColumnProps) {
  return (
    <section
      aria-label={`Kanban column ${status} with ${workOrders.length} work orders`}
      style={{
        flex: "1 1 16rem",
        minWidth: "16rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        padding: "0.75rem",
        background: "var(--color-page-bg)",
        border: "1px solid var(--color-border)",
        borderRadius: "0.5rem",
      }}
    >
      <h3
        style={{
          margin: 0,
          fontSize: "0.8125rem",
          fontWeight: 700,
          color: "var(--color-text-primary)",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>{status.replace(/_/g, " ")}</span>
        <span aria-label={`${workOrders.length} items`}>
          {workOrders.length}
        </span>
      </h3>
      {workOrders.map((wo) => (
        <WorkOrderCard key={wo.id} workOrder={wo} onOpen={onOpen} />
      ))}
    </section>
  );
}
