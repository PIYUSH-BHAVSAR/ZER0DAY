import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { test, expect, beforeEach, afterEach } from "vitest";
import {
  mockAnalyticsDataset,
  mockAdminReviews,
  mockBottlenecks,
  mockEscalations,
  mockHotspots,
} from "../fixtures/admin.fixtures";
import {
  applyHotspotFilters,
  buildAdminAnalytics,
  filterDatasetRows,
} from "../utils/analytics";
import { AnalyticsMetrics } from "../components/analytics/AnalyticsMetrics";
import { DepartmentComparison } from "../components/analytics/DepartmentComparison";
import { BottleneckPanel } from "../components/analytics/BottleneckPanel";
import { ReviewDetail } from "../components/reviews/ReviewDetail";
import { ReviewQueue } from "../components/reviews/ReviewQueue";
import { PolicyChangePreview } from "../components/policies/PolicyChangePreview";
import { ValidationResultView } from "../components/policies/ValidationResult";
import { PolicyHistory } from "../components/policies/PolicyHistory";
import { ActivePolicyCard } from "../components/policies/ActivePolicyCard";
import { EscalationDetail } from "../components/escalations/EscalationDetail";
import { SLAConfigurationForm } from "../components/escalations/SLAConfigurationForm";
import { HotspotMap } from "../components/hotspots/HotspotMap";
import { HotspotTable } from "../components/hotspots/HotspotTable";
import { HotspotDetail } from "../components/hotspots/HotspotDetail";
import { adminApi } from "../api/index";
import { mockAdapter, resetMockAdminStore } from "../api/mock";
import { realAdapter } from "../api/real";
import { citizenRoutes } from "../../citizen/routes";
import { departmentRoutes } from "../../department/routes";

function render(node: ReactNode): string {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

function metric(
  analytics: ReturnType<typeof buildAdminAnalytics>,
  key: string,
) {
  return analytics.metrics.find((m) => m.key === key);
}

beforeEach(() => {
  resetMockAdminStore();
});

afterEach(() => {
  resetMockAdminStore();
});

test("analytics filtering changes grievance and incident counts consistently", () => {
  const full = buildAdminAnalytics(mockAnalyticsDataset, {}, []);
  expect(metric(full, "totalGrievances")?.value).toBe(
    mockAnalyticsDataset.length,
  );
  expect(metric(full, "distinctIncidents")?.value).toBe(11);

  const waterOnly = buildAdminAnalytics(
    filterDatasetRows(mockAnalyticsDataset, { departmentId: "dept-001" }),
    { departmentId: "dept-001" },
    [],
  );
  expect(metric(waterOnly, "totalGrievances")?.value).toBe(5);
  expect(metric(waterOnly, "distinctIncidents")?.value).toBe(3);
  expect(
    waterOnly.departmentPerformance.filter(
      (d) => d.departmentId === "dept-001",
    ),
  ).toHaveLength(1);
});

test("resolution-reported grievances are not counted as citizen-confirmed closed", () => {
  const analytics = buildAdminAnalytics(mockAnalyticsDataset, {}, []);
  const closed = metric(analytics, "closed")?.value;
  const reportedOnly = metric(analytics, "resolutionReportedOnly")?.value;
  expect(closed).toBe(4);
  expect(reportedOnly).toBe(1);
  expect(metric(analytics, "reopened")?.value).toBe(1);
  expect(metric(analytics, "atRisk")?.value).toBe(3);
  expect(metric(analytics, "overdue")?.value).toBe(1);
});

test("SLA compliance exposes its denominator and unknown stays unknown", () => {
  const analytics = buildAdminAnalytics(mockAnalyticsDataset, {}, []);
  const sla = metric(analytics, "slaCompliance");
  expect(sla?.value).toBe(100);
  expect(sla?.denominatorNote).toContain("4/4 closed grievances");

  const electricity = buildAdminAnalytics(
    filterDatasetRows(mockAnalyticsDataset, { departmentId: "dept-003" }),
    { departmentId: "dept-003" },
    [],
  );
  expect(metric(electricity, "slaCompliance")?.value).toBeUndefined();
  expect(metric(electricity, "avgResolutionDays")?.value).toBeUndefined();

  const comparisonHtml = render(
    <DepartmentComparison
      rows={analytics.departmentPerformance}
      loading={false}
    />,
  );
  expect(comparisonHtml).toContain("denominator unavailable");

  const metricsHtml = render(
    <AnalyticsMetrics
      metrics={[
        {
          key: "unknownMetric",
          label: "Unknown metric",
          value: undefined,
          scope: "Scope unavailable",
        },
      ]}
      loading={false}
      timeRange="synthetic range"
    />,
  );
  expect(metricsHtml).toContain("Unknown metric");
  expect(metricsHtml).toContain("\u2014");
  expect(metricsHtml).toContain("Scope unavailable");
});

test("bottleneck panel labels recommendations as advisory with uncertainty", () => {
  const analytics = buildAdminAnalytics(
    mockAnalyticsDataset,
    {},
    mockBottlenecks,
  );
  const html = render(<BottleneckPanel bottlenecks={analytics.bottlenecks} />);
  expect(html).toContain("advisory");
  expect(html).toContain("Recommended administrative action");
  expect(html).toContain("Uncertainty");
});

test("review queue hides actions for restricted items and unauthorized roles", () => {
  const restricted = mockAdminReviews.find((r) => r.restricted)!;
  expect(restricted.aiRecommendation).toBeUndefined();

  const restrictedHtml = render(
    <ReviewDetail item={restricted} canAct onAction={() => undefined} />,
  );
  expect(restrictedHtml).toContain("Restricted review item");
  expect(restrictedHtml).not.toContain("AI recommendation");
  expect(restrictedHtml).not.toContain("<button");

  const openItem = mockAdminReviews[0];
  const unauthorizedHtml = render(
    <ReviewDetail item={openItem} canAct={false} onAction={() => undefined} />,
  );
  expect(unauthorizedHtml).toContain("authorized admin role");
  expect(unauthorizedHtml).not.toContain("<button");

  const queueHtml = render(
    <ReviewQueue items={mockAdminReviews} canAct onSelect={() => undefined} />,
  );
  expect(queueHtml).toContain("Low AI confidence");
  expect(queueHtml).toContain("Senior-level intervention required");
  expect(queueHtml).toContain("never rejects the citizen");
});

test("review actions are permission-checked, labeled simulated and never reject the grievance", async () => {
  const unauthorizedAction = await mockAdapter.submitReviewDecision("REV-A1", {
    action: "APPROVE_EVERYTHING",
  });
  expect(unauthorizedAction.success).toBe(false);
  expect(unauthorizedAction.errorCode).toBe("NOT_PERMITTED");

  const rejection = await adminApi.submitReviewDecision("REV-A4", {
    action: "REJECT_PROPOSAL",
    note: "Loop transfer should stay blocked.",
  });
  expect(rejection.simulated).toBe(true);
  expect(rejection.success).toBe(true);
  expect(rejection.message).toContain("grievance remains open");

  const queue = await adminApi.getAdminReviews();
  const decided = queue.find((r) => r.reviewId === "REV-A4");
  expect(decided?.reviewStatus).toBe("COMPLETED");

  const restricted = await mockAdapter.submitReviewDecision("REV-A2", {
    action: "REQUEST_INFO",
  });
  expect(restricted.success).toBe(false);
  expect(restricted.errorCode).toBe("NOT_PERMITTED");

  const backendError = await mockAdapter.submitReviewDecision("REV-A5", {
    action: "ASSIGN_HUMAN_REVIEW",
  });
  expect(backendError.success).toBe(false);
  expect(backendError.errorCode).toBe("BACKEND_ERROR");
});

test("invalid policy validation reports actionable errors and preserves the active version", async () => {
  const invalid = await adminApi.validatePolicyUpdate({
    fileName: "policy-v2-broken.demo",
    fileSizeKb: 12,
    fileType: "text/demo",
    payloadKind: "invalid-schema",
  });
  expect(invalid.valid).toBe(false);
  expect(invalid.previewReference).toBeUndefined();
  expect(invalid.errors.map((e) => e.code)).toContain("MISSING_REQUIRED_FIELD");
  expect(invalid.errors.map((e) => e.code)).toContain("DUPLICATE_CATEGORY");
  expect(invalid.errors.map((e) => e.code)).toContain("INVALID_SLA_VALUE");
  expect(invalid.warnings.length).toBeGreaterThan(0);

  const unknownDept = await adminApi.validatePolicyUpdate({
    fileName: "policy-v2-unknown-dept.demo",
    fileSizeKb: 9,
    fileType: "text/demo",
    payloadKind: "unknown-department",
  });
  expect(unknownDept.valid).toBe(false);
  expect(unknownDept.errors.map((e) => e.code)).toContain(
    "UNKNOWN_DEPARTMENT_REF",
  );

  const active = await adminApi.getActivePolicy();
  expect(active.version).toBe("policy-v1");

  const invalidHtml = render(<ValidationResultView result={invalid} />);
  expect(invalidHtml).toContain("active policy is preserved");
  expect(invalidHtml).toContain("MISSING REQUIRED FIELD");
  expect(invalidHtml).not.toContain("Apply update");

  const activeHtml = render(<ActivePolicyCard policy={active} />);
  expect(activeHtml).toContain("policy-v1");
  expect(activeHtml).toContain("demo-checksum-v1");
});

test("valid policy validation produces an old/new preview with impact counts and a new required field", async () => {
  const validation = await adminApi.validatePolicyUpdate({
    fileName: "policy-v2.demo",
    fileSizeKb: 14,
    fileType: "text/demo",
    payloadKind: "valid-v2",
  });
  expect(validation.valid).toBe(true);
  expect(validation.proposedVersion).toBe("policy-v2");
  expect(validation.previewReference).toBeDefined();

  const preview = await adminApi.getPolicyChangePreview(
    validation.previewReference!,
  );
  const kinds = preview.changes.map((c) => c.kind);
  expect(kinds).toContain("SLA_CHANGE");
  expect(kinds).toContain("DEPARTMENT_CHANGE");
  expect(kinds).toContain("FIELD_ADDED");
  expect(kinds).toContain("FIELD_REMOVED");

  const slaChange = preview.changes.find((c) => c.kind === "SLA_CHANGE");
  expect(slaChange?.oldValue).toBe("7 days");
  expect(slaChange?.newValue).toBe("5 days");

  const fieldAdded = preview.changes.find((c) => c.kind === "FIELD_ADDED");
  expect(fieldAdded?.newValue).toContain("affected_households");

  expect(preview.impact.affectedOpenGrievances).toBe(9);
  expect(preview.impact.affectedIncidents).toBe(4);
  expect(preview.impact.affectedWorkOrders).toBe(7);
  expect(preview.impact.recalculatedBaselineDeadlines).toBe(5);

  const previewHtml = render(
    <PolicyChangePreview changes={preview.changes} impact={preview.impact} />,
  );
  expect(previewHtml).toContain("7 days");
  expect(previewHtml).toContain("5 days");
  expect(previewHtml).toContain("affected_households");
  expect(previewHtml).toContain("Affected work orders");
});

test("explicit apply flow updates the master, exposes dynamic fields, preserves submission dates and reconciles", async () => {
  const validation = await adminApi.validatePolicyUpdate({
    fileName: "policy-v2.demo",
    fileSizeKb: 14,
    fileType: "text/demo",
    payloadKind: "valid-v2",
  });

  const applied = await adminApi.applyPolicyUpdate({
    previewReference: validation.previewReference!,
    proposedVersion: validation.proposedVersion!,
  });
  expect(applied.simulated).toBe(true);
  expect(applied.success).toBe(true);
  expect(applied.appliedVersion).toBe("policy-v2");
  expect(applied.reconciliation?.status).toBe("PARTIAL");
  expect(applied.reconciliation?.preservedSubmissionDates).toBe(9);
  expect(applied.reconciliation?.preservedDeadlineHistory).toBe(4);

  const active = await adminApi.getActivePolicy();
  expect(active.version).toBe("policy-v2");
  expect(active.categoryCount).toBe(7);

  const master = await adminApi.getCategoryMaster();
  const contamination = master.find(
    (entry) => entry.categoryId === "CAT-WS-02",
  );
  expect(contamination?.requiredIntakeFields).toContain("affected_households");
  const pipeline = master.find((entry) => entry.categoryId === "CAT-WS-01");
  expect(pipeline?.slaDays).toBe(5);
  expect(pipeline?.defaultPriority).toBe("URGENT");
  const drainage = master.find((entry) => entry.categoryId === "CAT-DR-01");
  expect(drainage?.responsibleDepartmentName).toBe("Sanitation");

  const fields = await adminApi.getDynamicFieldDefinitions();
  expect(
    fields.some(
      (f) =>
        f.fieldName === "affected_households" &&
        f.required &&
        f.fieldType === "number",
    ),
  ).toBe(true);

  const history = await adminApi.getPolicyHistory();
  const v2Entry = history.find((entry) => entry.version === "policy-v2");
  expect(v2Entry?.previousVersion).toBe("policy-v1");
  expect(v2Entry?.reconciliation?.preservedSubmissionDates).toBe(9);

  const historyHtml = render(<PolicyHistory entries={history} />);
  expect(historyHtml).toContain("policy-v2");
  expect(historyHtml).toContain("original submission dates");
});

test("repeated policy application is a no-op and stale previews are rejected", async () => {
  const first = await adminApi.validatePolicyUpdate({
    fileName: "policy-v2.demo",
    fileSizeKb: 14,
    fileType: "text/demo",
    payloadKind: "valid-v2",
  });
  const second = await adminApi.validatePolicyUpdate({
    fileName: "policy-v2-again.demo",
    fileSizeKb: 14,
    fileType: "text/demo",
    payloadKind: "valid-v2",
  });

  const applied = await adminApi.applyPolicyUpdate({
    previewReference: first.previewReference!,
    proposedVersion: first.proposedVersion!,
  });
  expect(applied.success).toBe(true);

  const noop = await adminApi.applyPolicyUpdate({
    previewReference: first.previewReference!,
    proposedVersion: first.proposedVersion!,
  });
  expect(noop.success).toBe(true);
  expect(noop.noop).toBe(true);
  expect(noop.message).toContain("already applied");
  const activeAfterNoop = await adminApi.getActivePolicy();
  expect(activeAfterNoop.version).toBe("policy-v2");

  const stale = await adminApi.applyPolicyUpdate({
    previewReference: second.previewReference!,
    proposedVersion: second.proposedVersion!,
  });
  expect(stale.success).toBe(false);
  expect(stale.errorCode).toBe("STALE_PREVIEW");
  expect(stale.message).toContain("stale preview");
});

test("SLA configuration validates positive values, updates the store and records history", async () => {
  const invalid = await mockAdapter.updateSLAConfiguration({
    categoryOrScope: "Water Supply — Pipeline burst",
    initialSlaDays: 0,
    supervisorEscalationDays: 2,
    seniorOfficerEscalationDays: 3,
  });
  expect(invalid.success).toBe(false);
  expect(invalid.errorCode).toBe("INVALID_VALUE");

  const unknownScope = await mockAdapter.updateSLAConfiguration({
    categoryOrScope: "Unknown scope",
    initialSlaDays: 5,
    supervisorEscalationDays: 1,
    seniorOfficerEscalationDays: 1,
  });
  expect(unknownScope.errorCode).toBe("NOT_FOUND");

  const valid = await adminApi.updateSLAConfiguration({
    categoryOrScope: "Water Supply — Pipeline burst",
    initialSlaDays: 5,
    supervisorEscalationDays: 3,
    seniorOfficerEscalationDays: 4,
  });
  expect(valid.simulated).toBe(true);
  expect(valid.success).toBe(true);
  expect(valid.message).toContain("pending the backend contract");

  const configs = await adminApi.getSLAConfiguration();
  const water = configs.find(
    (c) => c.categoryOrScope === "Water Supply — Pipeline burst",
  );
  expect(water?.initialSlaDays).toBe(5);
  expect(water?.supervisorEscalationDays).toBe(3);
  expect(water?.history.length).toBe(2);

  const formHtml = render(
    <SLAConfigurationForm
      configurations={configs}
      onUpdate={() => undefined}
      pending={false}
      lastResult={valid}
    />,
  );
  expect(formHtml).toContain("positive numbers");
  expect(formHtml).toContain("Configuration history");
  expect(formHtml).toContain("[Simulated]");
});

test("escalation views distinguish predicted risk, actual breach, senior intervention and no-op triggers", () => {
  const predicted = mockEscalations.find((r) => r.queue === "PREDICTED_RISK")!;
  const breach = mockEscalations.find((r) => r.queue === "ACTUAL_BREACH")!;
  const senior = mockEscalations.find(
    (r) => r.queue === "MANDATORY_HUMAN_INTERVENTION",
  )!;
  const noop = mockEscalations.find((r) => r.noopDuplicateTrigger)!;

  const predictedHtml = render(<EscalationDetail record={predicted} />);
  expect(predictedHtml).toContain("Predicted risk — not an actual breach");
  expect(predictedHtml).not.toContain("Actual SLA breach");

  const breachHtml = render(<EscalationDetail record={breach} />);
  expect(breachHtml).toContain("Actual SLA breach");
  expect(breachHtml).toContain("Previous deadline");

  const seniorHtml = render(<EscalationDetail record={senior} />);
  expect(seniorHtml).toContain("mandatory human-intervention state");
  expect(seniorHtml).toContain("Human intervention required");
  expect(seniorHtml).toContain("Supervisor (demo) → Senior Officer (demo)");

  const noopHtml = render(<EscalationDetail record={noop} />);
  expect(noopHtml).toContain("no-op replay");
  expect(noopHtml).not.toContain("<button");
});

test("hotspots separate duplicate reports from independent recurrences and filter predictably", () => {
  const duplicates = mockHotspots.find((h) => h.hotspotId === "HS-01")!;
  expect(duplicates.independentIncidentCount).toBe(1);
  expect(duplicates.associatedComplaintCount).toBe(10);
  expect(duplicates.duplicateReportCount).toBe(9);

  const recurring = mockHotspots.find((h) => h.hotspotId === "HS-02")!;
  expect(recurring.independentIncidentCount).toBe(2);
  expect(recurring.historicalIncidents).toHaveLength(2);
  expect(recurring.historicalIncidents[1].daysSincePrevious).toBe(28);

  const duplicatesHtml = render(<HotspotDetail hotspot={duplicates} />);
  expect(duplicatesHtml).toContain("Duplicate reports (not recurrences)");
  expect(duplicatesHtml).toContain("advisory — not a verified finding");
  expect(duplicatesHtml).toContain("requires admin approval");

  const recurringHtml = render(<HotspotDetail hotspot={recurring} />);
  expect(recurringHtml).toContain("28 days after the previous incident");

  expect(
    applyHotspotFilters(mockHotspots, { recurrenceSeverity: "HIGH" }).map(
      (h) => h.hotspotId,
    ),
  ).toEqual(["HS-02"]);
  expect(
    applyHotspotFilters(mockHotspots, { category: "Roads" }).map(
      (h) => h.hotspotId,
    ),
  ).toEqual(["HS-02"]);
  expect(
    applyHotspotFilters(mockHotspots, { category: "Sanitation" }),
  ).toHaveLength(0);
});

test("hotspot map renders an accessible fallback and the table carries the full data", () => {
  const mapHtml = render(
    <HotspotMap hotspots={mockHotspots} tilesAvailable={false} />,
  );
  expect(mapHtml).toContain("tile provider unavailable");
  expect(mapHtml).toContain("synthetic cluster cells");
  expect(mapHtml).toContain("no private household coordinates");
  expect(mapHtml.toLowerCase()).toContain("<svg");

  const tableHtml = render(
    <HotspotTable
      hotspots={mockHotspots}
      loading={false}
      onSelect={() => undefined}
    />,
  );
  for (const hotspot of mockHotspots) {
    expect(tableHtml).toContain(hotspot.broadLocality);
    expect(tableHtml).toContain(String(hotspot.independentIncidentCount));
  }
});

test("real admin adapter rejects every method with pending-contract errors and no mock fallback", async () => {
  await expect(realAdapter.getAdminAnalytics({})).rejects.toThrow(
    /pending backend contract/,
  );
  await expect(
    realAdapter.validatePolicyUpdate({
      fileName: "x",
      fileSizeKb: 1,
      fileType: "text/demo",
      payloadKind: "valid-v2",
    }),
  ).rejects.toThrow(/never falls back to mock data/);
  await expect(
    realAdapter.applyPolicyUpdate({
      previewReference: "preview-1",
      proposedVersion: "policy-v2",
    }),
  ).rejects.toThrow(/pending backend contract/);
  await expect(realAdapter.getHotspots()).rejects.toThrow(
    /GET \/api\/admin\/hotspots/,
  );
});

test("department and citizen route registrations are preserved", () => {
  expect(departmentRoutes.some((r) => r.path === "/department")).toBe(true);
  expect(citizenRoutes.some((r) => r.path === "/citizen")).toBe(true);
});
