import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { demoAccess, demoCases } from "../api/demoCases";
import { createMockCitizenApi } from "../api/mockCitizenApi";
import { GrievanceDetails, deadlineIndicator } from "../pages/Track";
import { translator } from "../i18n/labels";
import type { Grievance } from "../api/contracts";

const t = translator("en");
function html(item: Grievance, language: "en" | "hi" | "mr" = "en") {
  return renderToStaticMarkup(
    <GrievanceDetails
      item={item}
      language={language}
      t={translator(language)}
    />,
  );
}

it("keeps all six synthetic states behind matching credentials", async () => {
  const api = createMockCitizenApi();
  expect(demoCases.map((item) => item.status)).toEqual([
    "progress",
    "assigned",
    "registered",
    "progress",
    "escalated",
    "resolved",
  ]);
  expect(demoCases[2].timeline.map((event) => event.status)).toEqual([
    "registered",
  ]);
  for (const { reference, code } of demoAccess) {
    await expect(api.getGrievance(reference)).rejects.toMatchObject({
      code: "INVALID_TRACKING_ACCESS",
    });
    await expect(
      api.getGrievance(reference, {
        method: "recovery_code",
        recovery_code: "wrong",
      }),
    ).rejects.toMatchObject({ code: "INVALID_TRACKING_ACCESS" });
    const item = await api.getGrievance(reference, {
      method: "recovery_code",
      recovery_code: code,
    });
    expect(item.grievance_id).toBe(reference);
    expect(JSON.stringify(item)).not.toContain(code);
  }
  await expect(
    api.getGrievance(demoAccess[0].reference, {
      method: "recovery_code",
      recovery_code: demoAccess[1].code,
    }),
  ).rejects.toMatchObject({ code: "INVALID_TRACKING_ACCESS" });
});

it("renders only supplied timeline events in chronological order", () => {
  const item = demoCases[0];
  const markup = html(item);
  const timeline = markup.split("<ol>")[1].split("</ol>")[0];
  expect(timeline.match(/<li>/g)).toHaveLength(item.timeline.length);
  const sorted = [...item.timeline].sort(
    (a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at),
  );
  let previous = -1;
  for (const event of sorted) {
    const index = timeline.indexOf(`dateTime="${event.occurred_at}"`);
    expect(index).toBeGreaterThan(previous);
    previous = index;
  }
  expect(markup).toContain("Inspection scheduled");
  expect(markup).toContain("Please share a nearby landmark");
  expect(markup).toContain("image/jpeg");
  expect(markup).not.toContain("Municipal sources");
  expect(markup).not.toMatch(/officer|AI reasoning|recovery code/i);
});

it("shows overdue and escalation without inventing timeline steps", () => {
  const overdue = demoCases[3];
  expect(html(overdue)).toContain("Overdue");
  const escalated = demoCases[4];
  const markup = html(escalated);
  expect(markup).toContain("Escalation level");
  expect(markup).toContain("Escalated");
  expect(markup.match(/<li>/g)).toHaveLength(escalated.timeline.length);
  expect(
    deadlineIndicator(
      "2026-01-02T00:00:00Z",
      "progress",
      t,
      Date.parse("2026-01-01T00:00:00Z"),
    ),
  ).toContain("Remaining");
  expect(
    deadlineIndicator(
      "2026-01-01T00:00:00Z",
      "progress",
      t,
      Date.parse("2026-01-02T00:00:00Z"),
    ),
  ).toContain("Overdue");
  expect(
    deadlineIndicator(
      "2026-01-01T00:00:00Z",
      "resolved",
      t,
      Date.parse("2026-01-02T00:00:00Z"),
    ),
  ).toBe("Resolved");
});

it("handles absent optional fields and localizes labels", () => {
  const item: Grievance = {
    grievance_id: "DEMO-EMPTY",
    description: "Sample",
    status: "registered",
    category: null,
    department: null,
    timeline: [],
    simulated: true,
  };
  for (const language of ["en", "hi", "mr"] as const) {
    const markup = html(item, language);
    expect(markup).toContain(translator(language)("noTimeline"));
    expect(markup).toContain(translator(language)("notAvailable"));
    expect(markup).not.toContain(translator(language)("municipalCitations"));
  }
  expect(
    html({
      ...item,
      municipal_citations: [{ title: "Provided source", page: 2 }],
    }),
  ).toContain("Provided source");
});
