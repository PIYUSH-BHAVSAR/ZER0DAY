import type {
  AdminAnalytics,
  AdminAnalyticsFilters,
  AdminDatasetRow,
  AnalyticsMetric,
  Bottleneck,
  CategoryDistribution,
  DepartmentPerformance,
  Hotspot,
  HotspotFilters,
  StatusTrendPoint,
} from "../api/contracts";

const OPEN_STATUSES = new Set([
  "REGISTERED",
  "ASSIGNED",
  "HUMAN_REVIEW",
  "IN_PROGRESS",
  "EVIDENCE_REVIEW",
  "RESOLUTION_REPORTED",
  "AWAITING_CITIZEN_CONFIRMATION",
  "REOPENED",
  "ESCALATED",
]);

const PENDING_STATUSES = new Set([
  "ASSIGNED",
  "HUMAN_REVIEW",
  "IN_PROGRESS",
  "EVIDENCE_REVIEW",
]);

/** Pure filter — shared by the mock adapter, pages and tests. */
export function filterDatasetRows(
  rows: AdminDatasetRow[],
  filters: AdminAnalyticsFilters,
): AdminDatasetRow[] {
  return rows.filter((row) => {
    if (filters.departmentId && row.departmentId !== filters.departmentId)
      return false;
    if (filters.category && row.category !== filters.category) return false;
    if (filters.priority && row.priority !== filters.priority) return false;
    if (filters.grievanceStatus && row.status !== filters.grievanceStatus)
      return false;
    if (filters.dateFrom && row.registeredAt < filters.dateFrom) return false;
    if (filters.dateTo && row.registeredAt > filters.dateTo + "T23:59:59Z")
      return false;
    return true;
  });
}

export function applyHotspotFilters(
  hotspots: Hotspot[],
  filters: HotspotFilters,
): Hotspot[] {
  return hotspots.filter((h) => {
    if (filters.category && h.category !== filters.category) return false;
    if (filters.departmentName && h.departmentName !== filters.departmentName)
      return false;
    if (filters.broadLocality && h.broadLocality !== filters.broadLocality)
      return false;
    if (
      filters.recurrenceSeverity &&
      h.recurrenceSeverity !== filters.recurrenceSeverity
    )
      return false;
    return true;
  });
}

function average(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  return (
    Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10
  );
}

export function buildAdminAnalytics(
  rows: AdminDatasetRow[],
  filters: AdminAnalyticsFilters,
  bottlenecks: Bottleneck[],
): AdminAnalytics {
  const visible = filterDatasetRows(rows, filters);

  const closed = visible.filter((r) => r.status === "CLOSED");
  const compliancePerDepartment = new Map<
    string,
    { closed: number; compliant: number }
  >();
  for (const row of closed) {
    const entry = compliancePerDepartment.get(row.departmentId) ?? {
      closed: 0,
      compliant: 0,
    };
    entry.closed += 1;
    if (row.compliantClosed) entry.compliant += 1;
    compliancePerDepartment.set(row.departmentId, entry);
  }

  const departmentIds = [...new Set(rows.map((r) => r.departmentId))];
  const referenceRows = rows;

  const departmentPerformance: DepartmentPerformance[] = departmentIds.map(
    (departmentId) => {
      const deptRows = referenceRows.filter(
        (r) => r.departmentId === departmentId,
      );
      const departmentName = deptRows[0]?.departmentName ?? departmentId;
      const compliance = compliancePerDepartment.get(departmentId);
      const slaCompliance =
        compliance && compliance.closed > 0
          ? Math.round((compliance.compliant / compliance.closed) * 100)
          : undefined;
      return {
        departmentId,
        departmentName,
        assignedWorkOrders: deptRows.length,
        pendingWorkOrders: deptRows.filter((r) =>
          PENDING_STATUSES.has(r.status),
        ).length,
        blockedWorkOrders: deptRows.filter((r) => r.blockedWorkOrder).length,
        completedWorkOrders: deptRows.filter((r) => r.completedWorkOrder)
          .length,
        distinctIncidents: new Set(
          deptRows.map((r) => r.incidentKey).filter(Boolean),
        ).size,
        averageResolutionDays: average(
          deptRows
            .filter((r) => r.status === "CLOSED")
            .map((r) => r.resolutionDays)
            .filter((d): d is number => d !== undefined),
        ),
        slaCompliance,
        slaComplianceDenominator: compliance?.closed,
        atRiskCount: deptRows.filter((r) => r.atRisk).length,
        overdueCount: deptRows.filter((r) => r.breached).length,
      };
    },
  );

  const categoryMap = new Map<string, CategoryDistribution>();
  for (const row of visible) {
    const entry = categoryMap.get(row.category) ?? {
      category: row.category,
      grievanceCount: 0,
      incidentCount: 0,
    };
    entry.grievanceCount += 1;
    categoryMap.set(row.category, entry);
  }
  for (const entry of categoryMap.values()) {
    const incidentKeys = new Set(
      visible
        .filter((r) => r.category === entry.category && r.incidentKey)
        .map((r) => r.incidentKey),
    );
    entry.incidentCount = incidentKeys.size;
  }

  const statusCounts = new Map<string, number>();
  for (const row of visible) {
    statusCounts.set(row.status, (statusCounts.get(row.status) ?? 0) + 1);
  }

  const trendMap = new Map<string, StatusTrendPoint>();
  for (const row of visible) {
    const period = row.registeredAt.slice(0, 7);
    const point = trendMap.get(period) ?? { period, registered: 0, closed: 0 };
    point.registered += 1;
    if (row.status === "CLOSED") point.closed += 1;
    trendMap.set(period, point);
  }

  const metrics: AnalyticsMetric[] = [
    {
      key: "totalGrievances",
      label: "Total grievances",
      value: visible.length,
      scope: "All citizen grievances in range",
    },
    {
      key: "distinctIncidents",
      label: "Distinct incidents",
      value: new Set(visible.map((r) => r.incidentKey).filter(Boolean)).size,
      scope: "Grouped incidents (separate from grievances)",
    },
    {
      key: "open",
      label: "Open grievances",
      value: visible.filter((r) => OPEN_STATUSES.has(r.status)).length,
      scope: "Not yet citizen-confirmed closed",
    },
    {
      key: "pending",
      label: "Pending grievances",
      value: visible.filter((r) => PENDING_STATUSES.has(r.status)).length,
      scope: "Assigned, in review or in progress",
    },
    {
      key: "resolved",
      label: "Resolved grievances",
      value: closed.length,
      scope: "Citizen-confirmed closures only",
    },
    {
      key: "closed",
      label: "Closed grievances",
      value: closed.length,
      scope: "Citizen-confirmed closures only",
    },
    {
      key: "reopened",
      label: "Reopened grievances",
      value: visible.filter((r) => r.status === "REOPENED").length,
      scope: "Disputed resolutions reopened on the same reference",
    },
    {
      key: "humanReview",
      label: "Human-review queue",
      value: visible.filter((r) => r.status === "HUMAN_REVIEW").length,
      scope: "Grievances awaiting a human decision",
    },
    {
      key: "escalated",
      label: "Escalated grievances",
      value: visible.filter((r) => r.status === "ESCALATED").length,
      scope: "Currently in an escalation state",
    },
    {
      key: "atRisk",
      label: "Predicted SLA risk",
      value: visible.filter((r) => r.atRisk).length,
      scope: "Predicted risk — not actual breaches",
    },
    {
      key: "overdue",
      label: "Actual SLA breaches",
      value: visible.filter((r) => r.breached).length,
      scope: "Actual missed deadlines only",
    },
    {
      key: "avgResolutionDays",
      label: "Average valid resolution duration",
      value: average(
        closed
          .map((r) => r.resolutionDays)
          .filter((d): d is number => d !== undefined),
      ),
      unit: "days",
      scope: "Closed grievances with a valid resolution duration",
    },
    {
      key: "slaCompliance",
      label: "SLA compliance",
      value:
        closed.length > 0
          ? Math.round(
              (closed.filter((r) => r.compliantClosed).length / closed.length) *
                100,
            )
          : undefined,
      unit: "% of closed grievances",
      scope: "Compliant closures ÷ closed grievances",
      denominatorNote:
        closed.length > 0
          ? `${closed.filter((r) => r.compliantClosed).length}/${closed.length} closed grievances`
          : "Denominator unavailable — no closed grievances in range",
    },
    {
      key: "resolutionReportedOnly",
      label: "Resolution reported, awaiting confirmation",
      value: visible.filter((r) => r.status === "RESOLUTION_REPORTED").length,
      scope: "Not counted as closed until the citizen confirms",
    },
  ];

  return {
    timeRange: "November–December 2026 (synthetic)",
    filtersApplied: filters,
    metrics,
    departmentPerformance,
    categoryDistribution: [...categoryMap.values()].sort(
      (a, b) => b.grievanceCount - a.grievanceCount,
    ),
    statusDistribution: [...statusCounts.entries()].map(([status, count]) => ({
      status: status as AdminAnalytics["statusDistribution"][number]["status"],
      count,
    })),
    statusTrend: [...trendMap.values()].sort((a, b) =>
      a.period.localeCompare(b.period),
    ),
    bottlenecks,
    atRiskVsOverdue: departmentPerformance.map((d) => ({
      departmentName: d.departmentName,
      atRisk: d.atRiskCount,
      overdue: d.overdueCount,
    })),
  };
}
