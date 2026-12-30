import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { test, expect } from "vitest";
import App from "../src/App";
import { DevRoleProvider } from "../src/shared/auth/DevRoleContext";

function render(path: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <DevRoleProvider>
        <App />
      </DevRoleProvider>
    </MemoryRouter>,
  );
}

test("/ renders HackFusion landing page", () => {
  const html = render("/");
  expect(html.toLowerCase()).toContain("hackfusion");
});

test("/transparency renders transparency page", () => {
  const html = render("/transparency");
  expect(html.toLowerCase()).toContain("transparency");
});

test("/public/issues renders public issues page", () => {
  const html = render("/public/issues");
  expect(html.toLowerCase()).toMatch(/issues|public/);
});

test("/department renders department dashboard", () => {
  const html = render("/department");
  expect(html.toLowerCase()).toContain("department");
});

test("/department/work-orders renders work orders page", () => {
  const html = render("/department/work-orders");
  expect(html.toLowerCase()).toMatch(/work|order|department/);
});

test("/admin renders admin dashboard", () => {
  const html = render("/admin");
  expect(html.toLowerCase()).toContain("admin");
});

test("/super-admin renders super admin dashboard", () => {
  const html = render("/super-admin");
  expect(html.toLowerCase()).toMatch(
    /system health|super.?admin|observability/,
  );
});

test("/citizen renders awaiting implementation", () => {
  const html = render("/citizen");
  expect(html).toContain("Awaiting implementation.");
});

test("/nonexistent-xyz renders 404 page", () => {
  const html = render("/nonexistent-xyz");
  expect(html.toLowerCase()).toMatch(/not found|404|page not found/);
});
