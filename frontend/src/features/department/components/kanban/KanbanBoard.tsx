import type { WorkOrderSummary } from "../../api/contracts";
import {
  groupWorkOrdersByStatus,
  KANBAN_COLUMN_ORDER,
} from "../../utils/filters";
import { KanbanColumn } from "./KanbanColumn";
import { LoadingState } from "../../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../../shared/components/dashboard/common/ErrorState";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

interface KanbanBoardProps {
  workOrders: WorkOrderSummary[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  onOpen: (id: string) => void;
}

export function KanbanBoard({
  workOrders,
  loading,
  error,
  onRetry,
  onOpen,
}: KanbanBoardProps) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (workOrders.length === 0) {
    return (
      <EmptyState message="No work orders match your filters (empty department queue)." />
    );
  }

  const grouped = groupWorkOrdersByStatus(workOrders);

  return (
    <div
      style={{
        display: "flex",
        gap: "0.75rem",
        overflowX: "auto",
        paddingBottom: "0.5rem",
        alignItems: "flex-start",
      }}
    >
      {KANBAN_COLUMN_ORDER.map((status) => (
        <KanbanColumn
          key={status}
          status={status}
          workOrders={grouped[status]}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}
