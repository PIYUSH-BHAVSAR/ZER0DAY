import { renderToStaticMarkup } from "react-dom/server";
import { test, expect } from "vitest";
import { mockSystemHealth } from "../fixtures/superadmin.fixtures";
import { StatusBadge } from "../../../shared/components/dashboard/common/StatusBadge";

test("mockSystemHealth has correct component statuses", () => {
  const statuses = mockSystemHealth.components.map((c) => c.status);
  expect(statuses).toContain("HEALTHY");
  expect(statuses).toContain("DEGRADED");
  expect(statuses).toContain("MOCK");
  expect(statuses).toContain("UNKNOWN");
});

test("StatusBadge renders all work-order status variants", () => {
  const statusLabels: Array<[string, string]> = [
    ["READY", "READY"],
    ["BLOCKED", "BLOCKED"],
    ["IN_PROGRESS", "IN PROGRESS"],
    ["EVIDENCE_REVIEW", "EVIDENCE REVIEW"],
    ["COMPLETED", "COMPLETED"],
  ];
  for (const [status, expectedLabel] of statusLabels) {
    const html = renderToStaticMarkup(
      <StatusBadge type="work-order" status={status} />,
    );
    // Must contain the visible label text — not just a colored dot
    expect(html).toContain(expectedLabel);
  }
});

test("StatusBadge renders UNKNOWN for unknown status", () => {
  const html = renderToStaticMarkup(
    <StatusBadge type="work-order" status="SOMETHING_WEIRD" />,
  );
  expect(html.toUpperCase()).toContain("UNKNOWN");
});
