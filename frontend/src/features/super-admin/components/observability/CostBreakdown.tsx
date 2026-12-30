import type { CostRecord } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

const CLASSIFICATION_LABELS: Record<string, string> = {
  actual: "Actual (provider-reported)",
  estimated: "Estimated (demonstration rate — not actual billed amount)",
  unknown: "Unknown — billing not configured",
  zero: "Zero / free",
};

export function CostBreakdown({ records }: { records: CostRecord[] }) {
  if (records.length === 0) {
    return <EmptyState message="No cost records available." />;
  }

  const currencies = new Set(records.map((r) => r.currency).filter(Boolean));

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Costs are classified as actual, estimated, unknown or zero. Estimated
        costs use demonstration rates and are not actual billed amounts.
        {currencies.size > 1
          ? " Different currencies are shown separately and never combined."
          : ""}
      </p>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.875rem",
          }}
        >
          <thead>
            <tr
              style={{
                borderBottom: "2px solid var(--color-border)",
                background: "#F8FAFC",
              }}
            >
              {[
                "Provider",
                "Service",
                "Model",
                "Quantity",
                "Unit",
                "Currency",
                "Amount",
                "Classification",
                "Note",
              ].map((h) => (
                <th
                  key={h}
                  scope="col"
                  style={{
                    textAlign: "left",
                    padding: "0.5rem 0.75rem",
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((r, i) => (
              <tr
                key={i}
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <td style={{ padding: "0.5rem 0.75rem" }}>{r.provider}</td>
                <td style={{ padding: "0.5rem 0.75rem" }}>{r.service}</td>
                <td style={{ padding: "0.5rem 0.75rem" }}>{r.model ?? "—"}</td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {r.usageQuantity?.toLocaleString() ?? "—"}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {r.billingUnit ?? "—"}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {r.currency ?? "—"}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {r.amount === undefined
                    ? "Unknown"
                    : r.amount === 0
                      ? "0"
                      : r.amount.toFixed(4)}
                </td>
                <td style={{ padding: "0.5rem 0.75rem", fontSize: "0.75rem" }}>
                  {CLASSIFICATION_LABELS[r.classification] ?? r.classification}
                </td>
                <td
                  style={{
                    padding: "0.5rem 0.75rem",
                    fontSize: "0.75rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  {r.note ?? ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
