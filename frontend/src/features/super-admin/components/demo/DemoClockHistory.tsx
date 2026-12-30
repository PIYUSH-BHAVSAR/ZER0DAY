import type { DemoClockHistoryEntry } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { formatISTDateTime } from "../../../../shared/utils/format";

const COLUMNS = [
  { key: "advancementRef", header: "Ref" },
  {
    key: "requestedDays",
    header: "Days",
    render: (h: DemoClockHistoryEntry) => `+${h.requestedDays}`,
  },
  {
    key: "previousEffectiveTime",
    header: "From",
    render: (h: DemoClockHistoryEntry) =>
      formatISTDateTime(h.previousEffectiveTime),
  },
  {
    key: "newEffectiveTime",
    header: "To",
    render: (h: DemoClockHistoryEntry) => formatISTDateTime(h.newEffectiveTime),
  },
  { key: "escalationCount", header: "Escalations" },
  { key: "noopCount", header: "No-ops" },
  { key: "humanInterventionCount", header: "Human int." },
  { key: "outcome", header: "Outcome" },
  {
    key: "processedAt",
    header: "Processed at",
    render: (h: DemoClockHistoryEntry) => formatISTDateTime(h.processedAt),
  },
  { key: "actor", header: "Actor" },
];

interface DemoClockHistoryProps {
  history: DemoClockHistoryEntry[];
  onReset?: () => void;
  isDev: boolean;
}

export function DemoClockHistory({
  history,
  onReset,
  isDev,
}: DemoClockHistoryProps) {
  return (
    <div>
      <DataTable<DemoClockHistoryEntry>
        columns={COLUMNS}
        data={history}
        loading={false}
        error={null}
        emptyMessage="No clock advancements recorded yet."
      />
      {isDev && onReset && (
        <button
          type="button"
          onClick={onReset}
          style={{
            marginTop: "1rem",
            padding: "0.375rem 0.75rem",
            border: "1px solid var(--color-warning)",
            color: "var(--color-warning)",
            background: "transparent",
            borderRadius: "0.375rem",
            cursor: "pointer",
            fontSize: "0.875rem",
            fontWeight: 600,
          }}
        >
          Reset simulated demonstration
        </button>
      )}
    </div>
  );
}
