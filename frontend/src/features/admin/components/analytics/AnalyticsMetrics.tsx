import type { AnalyticsMetric } from "../../api/contracts";
import { MetricCard } from "../../../../shared/components/dashboard/common/MetricCard";

export function AnalyticsMetrics({
  metrics,
  loading,
  timeRange,
}: {
  metrics: AnalyticsMetric[];
  loading: boolean;
  timeRange: string;
}) {
  return (
    <section aria-label="Administrative analytics metrics">
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Time range: {timeRange}. Grievance, incident and work-order counts are
        reported separately; closed counts include citizen-confirmed closures
        only.
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(11rem, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        {metrics.map((metric) => (
          <MetricCard
            key={metric.key}
            label={metric.label}
            value={metric.value}
            unit={metric.unit}
            loading={loading}
            description={`${metric.scope}${
              metric.denominatorNote ? ` — ${metric.denominatorNote}` : ""
            }`}
          />
        ))}
      </div>
    </section>
  );
}
