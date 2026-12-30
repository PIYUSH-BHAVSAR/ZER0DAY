import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { test, expect } from "vitest";
import {
  mockPublicIssues,
  mockPublicStatistics,
} from "../fixtures/public.fixtures";
import { DevRoleProvider } from "../../../shared/auth/DevRoleContext";

const PROHIBITED_FIELDS = [
  "citizenId",
  "citizenName",
  "phone",
  "email",
  "grievanceId",
  "incidentId",
  "exactLat",
  "exactLng",
] as const;

test("no PublicIssue fixture contains prohibited PII fields", () => {
  for (const issue of mockPublicIssues) {
    for (const field of PROHIBITED_FIELDS) {
      expect(issue).not.toHaveProperty(field);
    }
  }
});

test("PublicStatistics.dataScope contains synthetic or demo", () => {
  expect(mockPublicStatistics.dataScope.toLowerCase()).toMatch(
    /synthetic|demo/,
  );
});

test("TransparencyPage renders with Transparency text", async () => {
  const { TransparencyPage } = await import("../pages/TransparencyPage");
  const html = renderToStaticMarkup(
    <MemoryRouter>
      <DevRoleProvider>
        <TransparencyPage />
      </DevRoleProvider>
    </MemoryRouter>,
  );
  expect(html.toLowerCase()).toContain("transparency");
});
