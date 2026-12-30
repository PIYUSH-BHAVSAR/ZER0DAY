import type { PublicStats } from "../../api/contracts";
import { MetricCard } from "../../../../shared/components/dashboard/common/MetricCard";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function PublicMetrics({
  stats,
  loading,
}: {
  stats: PublicStats | null;
  loading: boolean;
}) {
  return (
    <section aria-label="Public aggregate statistics">
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Reporting period: {stats?.reportingPeriod ?? "Unknown"} · Last updated:{" "}
        {stats?.lastUpdatedAt
          ? formatISTDateTime(stats.lastUpdatedAt)
          : "Unknown"}{" "}
        · Grievance, incident and work-order counts are reported separately.
        Closed ≠ resolved.
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(10rem, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <MetricCard
          label="Total public grievances"
          value={stats?.totalPublicGrievances}
          loading={loading}
          description="Distinct citizen grievance references"
        />
        <MetricCard
          label="Distinct incidents"
          value={stats?.distinctPublicIncidents}
          loading={loading}
          description="Grouped incidents (separate count)"
        />
        <MetricCard label="Open" value={stats?.open} loading={loading} />
        <MetricCard
          label="In progress"
          value={stats?.inProgress}
          loading={loading}
        />
        <MetricCard
          label="Resolved"
          value={stats?.resolved}
          loading={loading}
          description="Resolution reported, awaiting confirmation"
        />
        <MetricCard
          label="Closed"
          value={stats?.closed}
          loading={loading}
          description="Citizen-confirmed closures only"
        />
        <MetricCard
          label="Avg resolution (days)"
          value={stats?.avgResolutionDays}
          loading={loading}
        />
        <MetricCard
          label="SLA compliance"
          value={
            stats?.slaCompliance !== undefined
              ? `${stats.slaCompliance}%`
              : undefined
          }
          loading={loading}
          description={
            stats?.slaComplianceDenominator !== undefined
              ? `of ${stats.slaComplianceDenominator} closed grievances`
              : "Denominator unavailable"
          }
        />
      </div>
      <p
        style={{
          margin: "0 0 1.5rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        {stats?.dataScope}
      </p>
    </section>
  );
}
