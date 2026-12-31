import { expect, it, vi, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { DevRoleProvider } from "./DevRoleContext";
import { request, setAccessToken } from "../api/client";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setAccessToken();
});
it.each([
  "/department/review",
  "/admin",
  "/super-admin/demo-clock",
  "/citizen/chat",
])("gates staff content at %s", (path) => {
  vi.stubEnv("VITE_DASHBOARD_API_MODE", "real");
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <DevRoleProvider>
        <span>panel content</span>
      </DevRoleProvider>
    </MemoryRouter>,
  );
  expect(html.includes("Work email")).toBe(path !== "/citizen/chat");
  expect(html.includes("panel content")).toBe(path === "/citizen/chat");
});
it("keeps staff credentials out of guest requests", async () => {
  setAccessToken("staff");
  const seen: (string | null)[] = [];
  vi.stubGlobal("fetch", async (_url: string, options: RequestInit) => {
    seen.push(new Headers(options.headers).get("authorization"));
    return new Response("{}");
  });
  for (const path of [
    "/auth/me",
    "intake/messages",
    "/api/citizen/cases/example",
  ])
    await request(path);
  expect(seen).toEqual(["Bearer staff", null, null]);
});
