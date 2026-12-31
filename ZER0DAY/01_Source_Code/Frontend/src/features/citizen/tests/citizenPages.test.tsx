import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, useRoutes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { citizenRoutes } from "../routes";
import { validMobile } from "../contact";
import { createMockCitizenApi } from "../api/mockCitizenApi";
import manifest from "../pwa/citizen.webmanifest?raw";

const mode = vi.hoisted(() => ({ useMockApi: true }));
vi.mock("../api/config", () => mode);

function Routes() {
  return useRoutes(citizenRoutes);
}
function render(path: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={["/citizen" + path]}>
      <Routes />
    </MemoryRouter>,
  );
}

describe("citizen pages", () => {
  it.each([
    ["", "No registration required."],
    ["/login", "Track your complaint"],
    ["/profile", "Notification preference"],
    ["/track", "Grievance reference"],
    ["/chat", "Citizen assistant"],
  ])("renders %s within the demo layout", (path, title) => {
    const html = render(path);
    expect(html).toContain(title);
    expect(html).toContain("Demo data");
    expect(html).toContain("HackFusion prototype");
    expect(html).toContain('href="/citizen/profile"');
    expect(html).not.toContain("Install app");
  });
  it("keeps demos and private actions out of unauthenticated HTTP mode", () => {
    mode.useMockApi = false;
    try {
      for (const path of ["", "/login", "/track", "/chat"]) {
        const html = render(path);
        expect(html).not.toMatch(/DEMO-|Demo data|SAMPLE-|Mobile number/);
        if (path === "/chat" || path === "/track") {
          expect(html).toContain("Guest services are unavailable");
          expect(html).toMatch(/<input[^>]*disabled/);
        }
      }
    } finally {
      mode.useMockApi = true;
    }
  });
  it("keeps local complaint input available offline while blocking tracking and backend actions", () => {
    vi.stubGlobal("navigator", { onLine: false });
    mode.useMockApi = false;
    try {
      const chat = render("/chat");
      const track = render("/track");
      expect(chat).toContain("Offline");
      expect(chat).toContain("Describe the issue");
      expect(track).toContain("Guest services are unavailable");
      expect(track).toMatch(/<input[^>]*disabled/);
      mode.useMockApi = true;
      expect(render("/track")).toContain("Tracking updates need a connection");
    } finally {
      mode.useMockApi = true;
      vi.unstubAllGlobals();
    }
  });
  it("offers direct guest entry and withholds details until tracking succeeds", () => {
    const home = render("");
    expect(home).toContain("Start conversation");
    expect(home).toContain('href="/citizen/chat"');
    expect(home).toContain('href="/citizen/track"');
    expect(home).not.toContain("Awaiting implementation");
    expect(render("/login")).toContain("Continue as guest");
    expect(render("/profile")).toContain("Guest profile");
    const track = render("/track");
    expect(track).toContain("Recovery code");
    expect(track).toContain('type="password"');
    expect(home + track).not.toMatch(
      /Water supply interruption|Streetlight not working|Demo water department/,
    );
  });
  it("validates local input without verifying an identity", () => {
    expect(validMobile("९०००००००००")).toBe(true);
    expect(validMobile("9000000000")).toBe(true);
    expect(validMobile("1000000000")).toBe(false);
    expect(validMobile("9abcdefghi")).toBe(false);
  });
  it("keeps the manifest and both PNG sizes scoped to citizen", () => {
    const data = JSON.parse(manifest);
    expect(data).toMatchObject({
      name: "Nanded Citizen Connect",
      short_name: "Citizen Connect",
      start_url: "/citizen/",
      scope: "/citizen/",
      display: "standalone",
    });
    expect(data.icons).toHaveLength(2);
    for (const [index, size] of [192, 512].entries()) {
      const icon = data.icons[index];
      expect(icon.sizes).toBe(size + "x" + size);
      expect(icon.purpose).toContain("maskable");
      const bytes = Uint8Array.from(atob(icon.src.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      expect([...bytes.slice(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      const png = new DataView(bytes.buffer);
      expect([png.getUint32(16), png.getUint32(20)]).toEqual([size, size]);
    }
  });
  it("returns a localized mock reply and a simulated timeline", async () => {
    const api = createMockCitizenApi();
    const reply = await api.sendMessage({
      session_id: null,
      channel: "web",
      language: "mr",
      message_id: crypto.randomUUID(),
      text: "नमुना",
      attachments: [],
    });
    expect(reply.response_text).toContain("परिसर");
    expect(
      await api.getGrievance("DEMO-1042", {
        method: "recovery_code",
        recovery_code: "SAMPLE-42",
      }),
    ).toMatchObject({
      simulated: true,
      timeline: expect.arrayContaining([
        expect.objectContaining({ status: "registered" }),
        expect.objectContaining({ status: "assigned" }),
        expect.objectContaining({ status: "progress" }),
      ]),
    });
  });
});
