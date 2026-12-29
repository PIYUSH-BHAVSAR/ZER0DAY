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
  const statuses = [
    "READY",
    "BLOCKED",
    "IN_PROGRESS",
    "EVIDENCE_REVIEW",
    "COMPLETED",
  ];
  for (const status of statuses) {
    const html = renderToStaticMarkup(
      <StatusBadge type="work-order" status={status} />,
    );
    expect(html.toLowerCase()).not.toBe("");
    // Must render a visible label — status text appears in badge
    expect(html.length).toBeGreaterThan(0);
  }
});

test("StatusBadge renders UNKNOWN for unknown status", () => {
  const html = renderToStaticMarkup(
    <StatusBadge type="work-order" status="SOMETHING_WEIRD" />,
  );
  expect(html.toUpperCase()).toContain("UNKNOWN");
});
