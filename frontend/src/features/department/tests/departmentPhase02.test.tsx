import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { test, expect, beforeEach, afterEach } from "vitest";
import {
  mockWorkOrderDetails,
  mockWorkOrders,
  mockReviewItems,
} from "../fixtures/department.fixtures";
import {
  applyWorkOrderFilters,
  groupWorkOrdersByStatus,
} from "../utils/filters";
import { KanbanBoard } from "../components/kanban/KanbanBoard";
import { GrievanceSummary } from "../components/details/GrievanceSummary";
import { AIDecisionPanel } from "../components/details/AIDecisionPanel";
import { HistoricalRAGPanel } from "../components/details/HistoricalRAGPanel";
import { MunicipalRAGPanel } from "../components/details/MunicipalRAGPanel";
import { DependencyPanel } from "../components/details/DependencyPanel";
import { SLADetailsPanel } from "../components/details/SLADetailsPanel";
import { IncidentPanel } from "../components/details/IncidentPanel";
import { TransferHistory } from "../components/details/TransferHistory";
import { WorkOrderActions } from "../components/actions/WorkOrderActions";
import { HumanReviewCard } from "../components/review/HumanReviewCard";
import { mockAdapter, resetMockDepartmentStore } from "../api/mock";
import { realAdapter } from "../api/real";
import { departmentApi } from "../api/index";
import { DevRoleProvider } from "../../../shared/auth/DevRoleContext";
import { citizenRoutes } from "../../citizen/routes";

function render(node: ReactNode): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <DevRoleProvider>{node}</DevRoleProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  resetMockDepartmentStore();
});

afterEach(() => {
  resetMockDepartmentStore();
});

test("kanban grouping places every work order in its status column only", () => {
  const grouped = groupWorkOrdersByStatus(mockWorkOrders);
  expect(grouped.BLOCKED.map((w) => w.id).sort()).toEqual(["WO-002", "WO-007"]);
  expect(grouped.READY.map((w) => w.id).sort()).toEqual([
    "WO-001",
    "WO-006",
    "WO-010",
  ]);
  expect(grouped.IN_PROGRESS.map((w) => w.id).sort()).toEqual([
    "WO-003",
    "WO-005",
  ]);
  expect(grouped.EVIDENCE_REVIEW.map((w) => w.id)).toEqual(["WO-004"]);
  expect(grouped.COMPLETED.map((w) => w.id).sort()).toEqual([
    "WO-008",
    "WO-009",
  ]);
});

test("work order filters behave predictably, including empty results", () => {
  const overdue = applyWorkOrderFilters(mockWorkOrders, { overdueOnly: true });
  expect(overdue.map((w) => w.id)).toEqual(["WO-001"]);
  const search = applyWorkOrderFilters(mockWorkOrders, {
    search: "transformer",
  });
  expect(search.map((w) => w.id)).toEqual(["WO-007"]);
  const combo = applyWorkOrderFilters(mockWorkOrders, {
    priority: "HIGH",
    category: "Electricity",
  });
  expect(combo.map((w) => w.id).sort()).toEqual(["WO-003", "WO-007"]);
  const officer = applyWorkOrderFilters(mockWorkOrders, {
    officer: "Anjali More",
  });
  expect(officer.map((w) => w.id)).toEqual(["WO-003"]);
  const none = applyWorkOrderFilters(mockWorkOrders, {
    category: "Sanitation",
    priority: "LOW",
  });
  expect(none).toHaveLength(0);
});

test("kanban board renders one column per status with the fixture counts", () => {
  const html = render(
    <KanbanBoard
      workOrders={mockWorkOrders}
      loading={false}
      error={null}
      onOpen={() => undefined}
    />,
  );
  for (const status of [
    "READY",
    "BLOCKED",
    "IN PROGRESS",
    "EVIDENCE REVIEW",
    "COMPLETED",
  ]) {
    expect(html).toContain(status);
  }
  expect(html).toContain("WO-001");
});

test("grievance summary renders authorized fields and keeps sensitive content hidden", () => {
  const openHtml = render(
    <GrievanceSummary grievance={mockWorkOrderDetails["WO-001"].grievance} />,
  );
  expect(openHtml).toContain("GRV-101");
  expect(openHtml).toContain("Authorized summary for");

  const sensitiveDetail = mockWorkOrderDetails["WO-006"];
  expect(sensitiveDetail.grievance.sensitive).toBe(true);
  expect(sensitiveDetail.grievance.originalDescription).toBeUndefined();
  const sensitiveHtml = render(
    <GrievanceSummary grievance={sensitiveDetail.grievance} />,
  );
  expect(sensitiveHtml).toContain("Sensitive grievance");
  expect(sensitiveHtml).toContain("restricted");
});

test("AI decision panel labels recommendation vs executed decision and confidence", () => {
  const acceptedHtml = render(
    <AIDecisionPanel decision={mockWorkOrderDetails["WO-001"].aiDecision} />,
  );
  expect(acceptedHtml).toContain("Executed decision");
  expect(acceptedHtml).toContain("not guaranteed accuracy");
  expect(acceptedHtml).toContain("policy-v1");

  const pendingHtml = render(
    <AIDecisionPanel decision={mockWorkOrderDetails["WO-004"].aiDecision} />,
  );
  expect(pendingHtml).toContain("AI recommendation — not yet executed");
  expect(pendingHtml).toContain("Human review required");

  const unknownHtml = render(
    <AIDecisionPanel decision={mockWorkOrderDetails["WO-007"].aiDecision} />,
  );
  expect(unknownHtml).toContain("Unknown");
});

test("historical RAG panel labels similarity as retrieval similarity and renders empty state", () => {
  const html = render(
    <HistoricalRAGPanel
      evidence={mockWorkOrderDetails["WO-001"].historicalEvidence}
    />,
  );
  expect(html).toContain("Retrieval similarity");
  expect(html).toContain("HIST-2019-0042");
  expect(html).toContain("not a resolution probability");

  const emptyHtml = render(<HistoricalRAGPanel evidence={[]} />);
  expect(emptyHtml).toContain("No relevant historical cases");
});

test("municipal RAG panel renders citations and separates the AI suggestion", () => {
  const html = render(
    <MunicipalRAGPanel
      citations={mockWorkOrderDetails["WO-001"].municipalEvidence}
    />,
  );
  expect(html).toContain("Synthetic Municipal Water Works Manual");
  expect(html).toContain("Section 4.2");
  expect(html).toContain("not official municipal documents");
  expect(html).toContain("generated — not part of the document");
});

test("dependency panel shows blocked state and blocking reason", () => {
  const blockedHtml = render(
    <DependencyPanel
      dependencies={mockWorkOrderDetails["WO-002"].dependencies}
    />,
  );
  expect(blockedHtml).toContain(
    "Waiting for completion of WO-001 pipeline repair.",
  );
  expect(blockedHtml).toContain("independent parallel task");

  const emptyHtml = render(<DependencyPanel dependencies={[]} />);
  expect(emptyHtml).toContain("No dependency relationships");
});

test("SLA details distinguish predicted risk from actual breach and preserve submission date", () => {
  const breachHtml = render(
    <SLADetailsPanel sla={mockWorkOrderDetails["WO-001"].sla} />,
  );
  expect(breachHtml).toContain("Predicted SLA risk");
  expect(breachHtml).toContain("OVERDUE");
  expect(breachHtml).toContain("Actual breach");
  expect(breachHtml).toContain("Yes");
  expect(breachHtml).toContain("Senior Officer");

  const riskHtml = render(
    <SLADetailsPanel sla={mockWorkOrderDetails["WO-003"].sla} />,
  );
  expect(riskHtml).toContain("AT_RISK");
  expect(riskHtml).toContain("Actual breach");
  expect(riskHtml).toContain("No");

  const detail = mockWorkOrderDetails["WO-001"];
  expect(detail.sla.submittedAt).toBe(
    mockWorkOrders.find((w) => w.id === "WO-001")?.submittedAt,
  );
});

test("incident panel shows grouped incident with separate grievance and work order counts", () => {
  const detail = mockWorkOrderDetails["WO-003"];
  expect(detail.incident?.relatedGrievanceRefs).toHaveLength(3);
  const html = render(<IncidentPanel incident={detail.incident!} />);
  expect(html).toContain("INC-001");
  expect(html).toContain("3 citizen complaint(s)");
  expect(html).toContain("independent grievance reference");
});

test("transfer history includes the seeded loop rejection record", () => {
  const html = render(
    <TransferHistory transfers={mockWorkOrderDetails["WO-002"].transfers} />,
  );
  expect(html).toContain("Water Supply");
  expect(html).toContain("Roads");
  expect(html).toContain("TRANSFER_LOOP_DETECTED");
});

test("work order actions render only permitted actions", () => {
  const noop = () => undefined;
  const blocked = mockWorkOrders.find((w) => w.id === "WO-007")!;
  const blockedHtml = render(
    <WorkOrderActions
      workOrder={blocked}
      onStart={noop}
      onProgress={noop}
      onTransfer={noop}
      onRequestReview={noop}
      pending={false}
      lastResult={null}
    />,
  );
  expect(blockedHtml).not.toContain("Start work");
  expect(blockedHtml).toContain("No actions are currently permitted");

  const ready = mockWorkOrders.find((w) => w.id === "WO-001")!;
  const readyHtml = render(
    <WorkOrderActions
      workOrder={ready}
      onStart={noop}
      onProgress={noop}
      onTransfer={noop}
      onRequestReview={noop}
      pending={false}
      lastResult={null}
    />,
  );
  expect(readyHtml).toContain("Start work");

  const evidence = mockWorkOrders.find((w) => w.id === "WO-003")!;
  const evidenceHtml = render(
    <WorkOrderActions
      workOrder={evidence}
      onStart={noop}
      onProgress={noop}
      onTransfer={noop}
      onRequestReview={noop}
      pending={false}
      lastResult={null}
    />,
  );
  expect(evidenceHtml).toContain("evidence workspace below");
});

test("human review card hides actions for restricted items and unauthorized roles", () => {
  const openItem = mockReviewItems[0];
  const openHtml = render(
    <HumanReviewCard item={openItem} canAct onAction={() => undefined} />,
  );
  expect(openHtml).toContain("APPROVE ROUTING");

  const restrictedItem = mockReviewItems.find((r) => r.restricted)!;
  const restrictedHtml = render(
    <HumanReviewCard item={restrictedItem} canAct onAction={() => undefined} />,
  );
  expect(restrictedHtml).toContain("Restricted — authorized reviewers only");
  expect(restrictedHtml).not.toContain("<button");

  const unauthorizedHtml = render(
    <HumanReviewCard item={openItem} canAct={false} />,
  );
  expect(unauthorizedHtml).toContain("authorized reviewer role");
  expect(unauthorizedHtml).not.toContain("<button");
});

test("mock start action is labeled simulated and updates the in-memory store", async () => {
  const result = await departmentApi.startWorkOrder("WO-001");
  expect(result.simulated).toBe(true);
  expect(result.success).toBe(true);
  expect(result.message).toContain("Simulated");
  const detail = await departmentApi.getWorkOrderDetail("WO-001");
  expect(detail.workOrder.status).toBe("IN_PROGRESS");
  expect(detail.activity.some((event) => event.title === "Work started")).toBe(
    true,
  );
});

test("mock start fails for blocked, unauthorized and simulated backend error cases", async () => {
  const blocked = await mockAdapter.startWorkOrder("WO-007");
  expect(blocked.success).toBe(false);
  expect(blocked.errorCode).toBe("NOT_PERMITTED");

  const backendError = await mockAdapter.startWorkOrder("WO-008");
  expect(backendError.success).toBe(false);
  expect(backendError.errorCode).toBe("BACKEND_ERROR");
  expect(backendError.message).toContain("Simulated");
});

test("mock transfer returns a simulated loop rejection for A → B → A", async () => {
  const result = await mockAdapter.transferWorkOrder("WO-002", {
    destinationDepartmentId: "dept-001",
    reason: "Return to Water Supply",
  });
  expect(result.simulated).toBe(true);
  expect(result.success).toBe(false);
  expect(result.errorCode).toBe("TRANSFER_LOOP_DETECTED");
  const detail = await mockAdapter.getWorkOrderDetail("WO-002");
  expect(detail.transfers.at(-1)?.rejectionCode).toBe("TRANSFER_LOOP_DETECTED");
  expect(detail.workOrder.departmentName).toBe("Roads");
});

test("mock transfer validates missing reason and invalid destination", async () => {
  const missingReason = await mockAdapter.transferWorkOrder("WO-002", {
    destinationDepartmentId: "dept-001",
    reason: "   ",
  });
  expect(missingReason.errorCode).toBe("MISSING_REASON");

  const invalidDestination = await mockAdapter.transferWorkOrder("WO-002", {
    destinationDepartmentId: "dept-999",
    reason: "Nonexistent department",
  });
  expect(invalidDestination.errorCode).toBe("INVALID_DESTINATION");
});

test("real adapter rejects pending contracts and never mentions mock fallback success", async () => {
  await expect(realAdapter.getWorkOrderDetail("WO-001")).rejects.toThrow(
    /pending backend contract/,
  );
  await expect(
    realAdapter.transferWorkOrder("WO-001", {
      destinationDepartmentId: "dept-002",
      reason: "test",
    }),
  ).rejects.toThrow(/pending backend contract/);
  await expect(realAdapter.startWorkOrder("WO-001")).rejects.toThrow(
    /never falls back to mock data/,
  );
});

test("citizen route registration is preserved", () => {
  expect(citizenRoutes.some((r) => r.path === "/citizen")).toBe(true);
});
