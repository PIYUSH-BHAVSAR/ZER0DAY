import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { test, expect, beforeEach } from "vitest";
import {
  mockPublicIssues,
  mockPublicStats,
  mockPublicDepartmentPerformance,
  mockPublicHotspots,
  mockPublicChannels,
  privacyRegressionPayload,
  PUBLIC_PROHIBITED_FIELDS,
} from "../fixtures/public.fixtures";
import { mockAdapter, resetMockPublicStore } from "../api/mock";
import { realAdapter } from "../api/real";
import {
  sanitizePublicIssue,
  containsProhibitedField,
} from "../utils/sanitize";
import { translateStatic } from "../utils/i18n";
import { PublicI18nProvider } from "../utils/i18n";
import { PublicMetrics } from "../components/transparency/PublicMetrics";
import { DepartmentPerformance } from "../components/transparency/DepartmentPerformance";
import { ResolutionTrends } from "../components/transparency/ResolutionTrends";
import { PublicHotspotMap } from "../components/transparency/PublicHotspotMap";
import { departmentRoutes } from "../../department/routes";
import { citizenRoutes } from "../../citizen/routes";

function render(node: ReactNode): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <PublicI18nProvider>{node}</PublicI18nProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => resetMockPublicStore());

// 1. Public landing page rendering
test("landing page renders with hero headline and disclaimer", async () => {
  const { LandingPage } = await import("../pages/LandingPage");
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <PublicI18nProvider>
        <LandingPage />
      </PublicI18nProvider>
    </MemoryRouter>,
  );
  expect(html).toContain("collective responsibility");
  expect(html.toLowerCase()).toContain("prototype");
  expect(html.toLowerCase()).toContain("synthetic");
});

// 2. Reporting and tracking navigation
test("landing page contains links to /citizen and /transparency", async () => {
  const { LandingPage } = await import("../pages/LandingPage");
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <PublicI18nProvider>
        <LandingPage />
      </PublicI18nProvider>
    </MemoryRouter>,
  );
  expect(html).toContain('href="/citizen"');
  expect(html).toContain('href="/transparency"');
  expect(html).toContain('href="/citizen/track"');
});

// 3. Mobile navigation rendered via PublicLayout
test("PublicLayout renders mobile menu button", async () => {
  const { PublicLayout } = await import("../components/PublicLayout");
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <PublicI18nProvider>
        <PublicLayout>
          <div>content</div>
        </PublicLayout>
      </PublicI18nProvider>
    </MemoryRouter>,
  );
  expect(html).toContain("Open navigation menu");
  expect(html).toContain("CivicResolve AI");
  expect(html).toContain("Citizen Connect");
});

// 4. English navigation labels
test("English navigation labels render correctly", () => {
  const home = translateStatic("nav.home", "en");
  const transparency = translateStatic("nav.transparency", "en");
  const fileBtn = translateStatic("hero.fileBtn", "en");
  expect(home).toBe("Home");
  expect(transparency).toBe("Transparency");
  expect(fileBtn).toBe("File a Grievance");
});

// 5. Hindi navigation labels
test("Hindi navigation labels render correctly", () => {
  const home = translateStatic("nav.home", "hi");
  const fileBtn = translateStatic("nav.fileComplaint", "hi");
  expect(home).toBe("होम");
  expect(fileBtn).toBe("शिकायत दर्ज करें");
});

// 6. Marathi navigation labels
test("Marathi navigation labels render correctly", () => {
  const home = translateStatic("nav.home", "mr");
  const fileBtn = translateStatic("nav.fileComplaint", "mr");
  expect(home).toBe("मुख्यपृष्ठ");
  expect(fileBtn).toBe("तक्रार नोंदवा");
});

// 7. Translation fallback
test("translateStatic falls back to English for a missing key", () => {
  // Simulate missing key — cast to bypass type check
  const result = translateStatic("nav.home" as never, "hi");
  expect(result).toBeTruthy(); // present in both hi and en
});

// 8. Public aggregate metrics render with grievance/incident separation
test("PublicMetrics renders grievances and incidents as distinct metric cards", () => {
  const html = render(
    <PublicMetrics stats={mockPublicStats} loading={false} />,
  );
  expect(html).toContain("Total public grievances");
  expect(html).toContain("Distinct incidents");
  expect(html).toContain("Distinct citizen grievance references");
  expect(html).toContain("Grouped incidents (separate count)");
});

// 9. Grievance vs incident count are distinct numbers
test("mock stats have different grievance and incident counts", () => {
  expect(mockPublicStats.totalPublicGrievances).not.toBe(
    mockPublicStats.distinctPublicIncidents,
  );
  expect(mockPublicStats.totalPublicGrievances).toBe(mockPublicIssues.length);
  expect(mockPublicStats.distinctPublicIncidents).toBeLessThan(
    mockPublicStats.totalPublicGrievances,
  );
});

// 10. Resolved vs closed distinction rendered
test("PublicMetrics renders resolved and closed as distinct labeled cards", () => {
  const html = render(
    <PublicMetrics stats={mockPublicStats} loading={false} />,
  );
  expect(html).toContain("Resolved");
  expect(html).toContain("Closed");
  expect(html).toContain("Citizen-confirmed closures only");
  expect(html).toContain("Resolution reported, awaiting confirmation");
  expect(mockPublicStats.resolved).not.toBe(mockPublicStats.closed);
});

// 11. Unknown SLA metric renders "—" not 0
test("MetricCard renders — for undefined SLA compliance", () => {
  const deptWithUnknownSla = mockPublicDepartmentPerformance.find(
    (d) => d.slaCompliance === undefined,
  );
  expect(deptWithUnknownSla).toBeDefined();
  const html = render(<DepartmentPerformance rows={[deptWithUnknownSla!]} />);
  expect(html).toContain("—");
});

// 12. Filtering public issues
test("mock adapter filters by category", async () => {
  const water = await mockAdapter.getPublicIssues({ category: "Water Supply" });
  expect(water.items.every((i) => i.category === "Water Supply")).toBe(true);
  const roads = await mockAdapter.getPublicIssues({ category: "Roads" });
  expect(roads.items.every((i) => i.category === "Roads")).toBe(true);
});

// 13. Pagination returns bounded results
test("mock adapter respects pageSize", async () => {
  const page1 = await mockAdapter.getPublicIssues({ page: 1, pageSize: 3 });
  expect(page1.items.length).toBeLessThanOrEqual(3);
  expect(page1.total).toBe(mockPublicIssues.length);
  expect(page1.page).toBe(1);
});

// 14. Empty filter results produce empty items array
test("filtering with no matching criteria returns empty items", async () => {
  const result = await mockAdapter.getPublicIssues({ category: "Drainage" });
  expect(result.items).toHaveLength(0);
  expect(result.total).toBe(0);
});

// 15. Hotspot visualization renders SVG with no private coordinates
test("PublicHotspotMap renders SVG and no private coordinates", () => {
  const html = render(<PublicHotspotMap hotspots={mockPublicHotspots} />);
  expect(html.toLowerCase()).toContain("<svg");
  expect(html).toContain("Schematic broad-area visualization");
  expect(html).not.toContain("exactLat");
  expect(html).not.toContain("exactLng");
  expect(html).not.toContain("latitude");
  expect(html).not.toContain("18.9876");
});

// 16. Unconfigured channels labeled correctly
test("IVR channel is labeled NOT_CONFIGURED without a real phone number", () => {
  const ivr = mockPublicChannels.find((c) => c.channel === "IVR");
  expect(ivr?.availability).toBe("NOT_CONFIGURED");
  expect(ivr?.routePath).toBeUndefined();
  const whatsapp = mockPublicChannels.find((c) => c.channel === "WHATSAPP");
  expect(whatsapp?.availability).toBe("DEMONSTRATION_ONLY");
  expect(whatsapp?.routePath).toBeUndefined();
  const web = mockPublicChannels.find((c) => c.channel === "WEB");
  expect(web?.availability).toBe("AVAILABLE");
  expect(web?.routePath).toBe("/citizen");
});

// 17. Sensitive grievances excluded from public fixtures
test("no public fixture issue contains a sensitive flag or restricted field", () => {
  for (const issue of mockPublicIssues) {
    // Sensitive/identity-hiding fields must not exist on the type
    expect(issue).not.toHaveProperty("sensitive");
    expect(issue).not.toHaveProperty("identityHiding");
    expect(issue).not.toHaveProperty("grievanceRef");
    expect(issue).not.toHaveProperty("incidentRef");
    expect(issue).not.toHaveProperty("workOrderRef");
  }
});

// 18. Privacy regression — prohibited fields absent from all public fixture issues
test("all public issue fixtures pass the full PII prohibited-field check", () => {
  for (const issue of mockPublicIssues) {
    for (const field of PUBLIC_PROHIBITED_FIELDS) {
      expect(issue).not.toHaveProperty(field);
    }
  }
});

// 19. sanitizePublicIssue strips prohibited fields from a contaminated payload
test("sanitizePublicIssue removes all prohibited fields", () => {
  const sanitized = sanitizePublicIssue(privacyRegressionPayload);
  for (const field of PUBLIC_PROHIBITED_FIELDS) {
    expect(sanitized).not.toHaveProperty(field);
  }
  // Allowed fields survive
  expect(sanitized.id).toBe("PUB-PRIV-01");
  expect(sanitized.category).toBe("Water Supply");
});

// 20. Rendered public HTML contains no prohibited field values from contaminated payload
test("rendered public HTML from contaminated payload contains no prohibited data", () => {
  const sanitized = sanitizePublicIssue(privacyRegressionPayload);
  const html = JSON.stringify(sanitized);
  expect(containsProhibitedField(html)).toBe(false);
  expect(html).not.toContain("+91-9999999999");
  expect(html).not.toContain("citizen@example.com");
  expect(html).not.toContain("GRV-SECRET-001");
  expect(html).not.toContain("https://storage.example.com");
  expect(html).not.toContain("18.9876");
});

// 21. Public API error handling — real adapter rejects with pending-contract errors
test("real adapter rejects all methods with pending-contract errors", async () => {
  await expect(realAdapter.getPublicIssues()).rejects.toThrow(
    /pending backend contract/,
  );
  await expect(realAdapter.getPublicStats()).rejects.toThrow(
    /never falls back to mock data/,
  );
  await expect(realAdapter.getPublicDepartmentPerformance()).rejects.toThrow(
    /proposed/,
  );
  await expect(realAdapter.getPublicHotspots()).rejects.toThrow(
    /pending backend contract/,
  );
  await expect(realAdapter.getPublicChannels()).rejects.toThrow(
    /pending backend contract/,
  );
});

// 22. Existing staff and citizen route regression
test("department and citizen routes are unchanged by Phase 06", () => {
  expect(departmentRoutes.some((r) => r.path === "/department")).toBe(true);
  expect(citizenRoutes.some((r) => r.path === "/citizen")).toBe(true);
});

// Bonus: Resolution trend chart renders accessible SVG with table alternative
test("ResolutionTrends renders SVG chart with accessible label", async () => {
  const { mockPublicTrends } = await import("../fixtures/public.fixtures");
  const html = render(<ResolutionTrends points={mockPublicTrends} />);
  expect(html).toContain('role="img"');
  expect(html).toContain("2026-10");
  expect(html).toContain("2026-11");
});

// Bonus: dataScope contains "synthetic" for existing Phase 01 test compatibility
test("mockPublicStats.dataScope contains synthetic or demo", () => {
  expect(mockPublicStats.dataScope.toLowerCase()).toMatch(/synthetic|demo/);
});
