import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { test, expect } from "vitest";
import App from "../src/App";
test.each([
  ["/", "Grievance redressal"],
  ["/citizen", "Citizen"],
  ["/department", "Department"],
  ["/admin", "Admin"],
  ["/super-admin", "Super admin"],
  ["/transparency", "Transparency"],
])("renders %s", (path, title) => {
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  expect(html).toContain(title);
  expect(html).toContain("Awaiting implementation");
});
