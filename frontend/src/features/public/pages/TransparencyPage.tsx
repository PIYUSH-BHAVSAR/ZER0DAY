import React from "react";
import { publicApi } from "../api/index";
import type { PublicIssue, PublicStatistics } from "../api/contracts";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { MetricCard } from "../../../shared/components/dashboard/common/MetricCard";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";

const COLUMNS = [
  { key: "category", header: "Category" },
  {
    key: "subcategory",
    header: "Subcategory",
    render: (item: PublicIssue) => item.subcategory ?? "—",
  },
  { key: "broadArea", header: "Area" },
  { key: "status", header: "Status" },
  { key: "reportedMonth", header: "Month Reported" },
  { key: "departmentName", header: "Department" },
  {
    key: "resolutionDays",
    header: "Resolution Days",
    render: (item: PublicIssue) =>
      item.resolutionDays !== undefined ? String(item.resolutionDays) : "—",
  },
];

export function TransparencyPage() {
  const [stats, setStats] = React.useState<PublicStatistics | null>(null);
  const [issues, setIssues] = React.useState<PublicIssue[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([publicApi.getPublicStatistics(), publicApi.getPublicIssues()])
      .then(([s, p]) => {
        if (!cancelled) {
          setStats(s);
          setIssues(p.items);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load data");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      style={{ maxWidth: "72rem", margin: "0 auto", padding: "2rem 1.5rem" }}
    >
      <h1
        style={{
          fontSize: "1.75rem",
          fontWeight: 800,
          color: "var(--color-text-primary)",
          marginBottom: "0.5rem",
        }}
      >
        Transparency Dashboard
      </h1>
      <p style={{ color: "var(--color-text-secondary)", marginBottom: "1rem" }}>
        Anonymised, aggregated civic issue data for public accountability.
      </p>
      <DemoModeBanner />

      {error && (
        <div
          role="alert"
          style={{
            color: "var(--color-danger)",
            padding: "1rem 0",
            fontSize: "0.875rem",
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(10rem, 1fr))",
          gap: "1rem",
          margin: "1.5rem 0",
        }}
      >
        <MetricCard
          label="Total Resolved"
          value={stats?.totalResolved}
          loading={loading}
        />
        <MetricCard
          label="Avg Resolution"
          value={stats?.avgResolutionDays}
          unit="days"
          loading={loading}
        />
        <MetricCard
          label="Departments"
          value={stats?.departmentCount}
          loading={loading}
        />
      </div>

      <h2
        style={{
          fontSize: "1rem",
          fontWeight: 600,
          color: "var(--color-text-primary)",
          margin: "1.5rem 0 0.75rem",
        }}
      >
        Public Issues
      </h2>
      <DataTable<PublicIssue>
        columns={COLUMNS}
        data={issues}
        loading={loading}
        error={error}
        emptyMessage="No public issues available."
      />
    </div>
  );
}
