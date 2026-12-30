import type { Bottleneck } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

export function BottleneckPanel({
  bottlenecks,
}: {
  bottlenecks: Bottleneck[];
}) {
  if (bottlenecks.length === 0) {
    return (
      <EmptyState message="No bottleneck indicators were reported for this range." />
    );
  }
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Indicators and recommended actions are advisory — they are not verified
        causes, and uncertainty is shown where reported.
      </p>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "grid",
          gap: "0.75rem",
        }}
      >
        {bottlenecks.map((b) => (
          <li
            key={b.id}
            style={{
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              padding: "0.75rem",
            }}
          >
            <p style={{ margin: 0, fontWeight: 600, fontSize: "0.875rem" }}>
              {b.description}
            </p>
            <p
              style={{
                margin: "0.25rem 0 0",
                fontSize: "0.8125rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Department: {b.departmentName} · affected work orders:{" "}
              {b.affectedWorkOrders}
            </p>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem" }}>
              Evidence: {b.evidence}
            </p>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem" }}>
              Recommended administrative action: {b.recommendedAction}
            </p>
            {b.uncertainty && (
              <p
                style={{
                  margin: "0.25rem 0 0",
                  fontSize: "0.8125rem",
                  color: "var(--color-warning)",
                }}
              >
                Uncertainty: {b.uncertainty}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
