import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { test, expect } from "vitest";
import {
  mockWorkOrders,
  mockDepartmentOverview,
} from "../fixtures/department.fixtures";
import { MetricCard } from "../../../shared/components/dashboard/common/MetricCard";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";
import type { WorkOrderSummary } from "../api/contracts";

const VALID_STATUSES = [
  "READY",
  "BLOCKED",
  "IN_PROGRESS",
  "EVIDENCE_REVIEW",
  "COMPLETED",
] as const;
const VALID_PRIORITIES = ["URGENT", "HIGH", "MEDIUM", "LOW"] as const;

test("all 10 fixture work orders have valid status and priority", () => {
  expect(mockWorkOrders).toHaveLength(10);
  for (const wo of mockWorkOrders) {
    expect(VALID_STATUSES).toContain(wo.status);
    expect(VALID_PRIORITIES).toContain(wo.priority);
  }
});

test("mockDepartmentOverview counts are consistent", () => {
  const { ready, inProgress, blocked, completed, total } =
    mockDepartmentOverview;
  expect(ready + inProgress + blocked + completed).toBeLessThanOrEqual(total);
});

test("MetricCard renders em dash when value is undefined", () => {
  const html = renderToStaticMarkup(
    <MetricCard label="Test" value={undefined} />,
  );
  expect(html).toContain("\u2014");
});

test("MetricCard renders em dash when value is null", () => {
  const html = renderToStaticMarkup(<MetricCard label="Test" value={null} />);
  expect(html).toContain("\u2014");
});

test("DataTable renders empty message when data is empty array", () => {
  const columns = [{ key: "id", header: "ID" }];
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <DataTable<WorkOrderSummary>
        columns={columns}
        data={[]}
        loading={false}
        error={null}
      />
    </MemoryRouter>,
  );
  expect(html.toLowerCase()).toContain("no items found");
});
