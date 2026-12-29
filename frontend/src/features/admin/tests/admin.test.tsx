import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { test, expect } from "vitest";
import { mockAdminAnalytics } from "../fixtures/admin.fixtures";
import { DevRoleProvider } from "../../../shared/auth/DevRoleContext";

test("mockAdminAnalytics has 5 departments", () => {
  expect(mockAdminAnalytics.departmentPerformance).toHaveLength(5);
});

test("mockAdminAnalytics has 2 departments without slaCompliance", () => {
  const withoutSla = mockAdminAnalytics.departmentPerformance.filter(
    (d) => d.slaCompliance === undefined,
  );
  expect(withoutSla).toHaveLength(2);
});

test("AdminDashboard renders without crashing", async () => {
  const { AdminDashboard } = await import("../pages/AdminDashboard");
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <DevRoleProvider>
        <AdminDashboard />
      </DevRoleProvider>
    </MemoryRouter>,
  );
  expect(html.toLowerCase()).toContain("admin");
});
