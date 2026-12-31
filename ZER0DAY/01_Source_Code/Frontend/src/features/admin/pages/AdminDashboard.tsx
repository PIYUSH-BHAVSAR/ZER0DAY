import React from "react";
import { useAdminAnalytics } from "../hooks/useAdminData";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import {
  AnalyticsFiltersBar,
  filtersFromValues,
} from "../components/analytics/AnalyticsFilters";
import { AnalyticsMetrics } from "../components/analytics/AnalyticsMetrics";
import { DepartmentComparison } from "../components/analytics/DepartmentComparison";
import { CategoryDistribution } from "../components/analytics/CategoryDistribution";
import { StatusTrend } from "../components/analytics/StatusTrend";
import { BottleneckPanel } from "../components/analytics/BottleneckPanel";

export function AdminDashboard() {
  const [filterValues, setFilterValues] = React.useState<
    Record<string, string>
  >({});
  const filters = filtersFromValues(filterValues);
  const { data, loading, error, refetch } = useAdminAnalytics(filters);

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Administrative analytics — grievance, incident and work-order counts reported separately"
      />
      <DemoModeBanner />
      {error && <ErrorState message={error} onRetry={refetch} />}
      <AnalyticsFiltersBar
        values={filterValues}
        onChange={(key, value) =>
          setFilterValues((v) => ({ ...v, [key]: value }))
        }
        onClear={() => setFilterValues({})}
      />
      {loading && !data ? (
        <LoadingState />
      ) : (
        <>
          <AnalyticsMetrics
            metrics={data?.metrics ?? []}
            loading={loading}
            timeRange={data?.timeRange ?? "Unknown range"}
          />
          <SectionCard title="Department performance comparison">
            <DepartmentComparison
              rows={data?.departmentPerformance ?? []}
              loading={loading}
            />
          </SectionCard>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(18rem, 1fr))",
              gap: "1.5rem",
            }}
          >
            <SectionCard title="Grievance category distribution">
              <CategoryDistribution data={data?.categoryDistribution ?? []} />
            </SectionCard>
            <SectionCard title="Registration and closure trend">
              <StatusTrend points={data?.statusTrend ?? []} />
            </SectionCard>
          </div>
          <SectionCard title="Grievance status distribution (table alternative)">
            <ul
              style={{
                margin: 0,
                paddingLeft: "1.25rem",
                fontSize: "0.875rem",
              }}
            >
              {(data?.statusDistribution ?? []).map((row) => (
                <li key={row.status}>
                  {row.status.replace(/_/g, " ")} — {row.count} grievance(s)
                </li>
              ))}
            </ul>
          </SectionCard>
          <SectionCard title="At-risk versus overdue comparison (table alternative)">
            <ul
              style={{
                margin: 0,
                paddingLeft: "1.25rem",
                fontSize: "0.875rem",
              }}
            >
              {(data?.atRiskVsOverdue ?? []).map((row) => (
                <li key={row.departmentName}>
                  {row.departmentName} — predicted at risk {row.atRisk}, actual
                  overdue {row.overdue}
                </li>
              ))}
            </ul>
          </SectionCard>
          <SectionCard title="Bottleneck indicators (advisory)">
            <BottleneckPanel bottlenecks={data?.bottlenecks ?? []} />
          </SectionCard>
        </>
      )}
    </div>
  );
}
