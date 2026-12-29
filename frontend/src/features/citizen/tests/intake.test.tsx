import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "vitest";
import { createMockCitizenApi } from "../api/mockCitizenApi";
import type {
  Confirmation,
  ContactPreferences,
  Message,
  Session,
} from "../api/contracts";
import {
  preferences,
  manual,
  changeChoice,
  validMobile,
  validEmail,
} from "../contact";
import { Summary } from "../components/GrievanceReview";
import { translator } from "../i18n/labels";

function turn(
  text: string,
  session?: Session,
  update?: Message["update"],
): Message {
  return {
    text,
    session_id: session?.session_id ?? null,
    language: "en",
    channel: "web",
    attachments: [],
    message_id: crypto.randomUUID(),
    update,
  };
}
function version({ revision, schema_version }: Session) {
  return { revision, schema_version };
}
function confirm(session: Session): Confirmation {
  return {
    ...version(session),
    client_submission_id: crypto.randomUUID(),
    confirmed: true,
  };
}
const phone: ContactPreferences = {
  phone: "+919000001234",
  notification_consent: true,
  preferred_channel: "sms",
  preferred_language: "en",
};
const email: ContactPreferences = {
  email: "guest@example.org",
  notification_consent: true,
  preferred_channel: "email",
  preferred_language: "en",
};
function contactTurn(session: Session, contact: ContactPreferences) {
  return turn("contact_preferences", session, { ...version(session), contact });
}

it("consent starts off and resets on changes, with no manual destination retained", () => {
  expect(manual.consent).toBe(false);
  const choice = changeChoice(manual, {
    channel: "sms",
    destination: "9000001234",
  });
  expect(preferences(choice, "en")).toEqual(preferences(manual, "en"));
  const opted = changeChoice(choice, { consent: true });
  expect(preferences(opted, "en")).toEqual(phone);
  for (const change of [
    { channel: "voice" as const },
    { destination: "9000004321" },
  ]) {
    const changed = changeChoice(opted, change);
    expect(changed.consent).toBe(false);
    expect(preferences(changed, "hi")).toEqual({
      preferred_language: "hi",
      preferred_channel: "manual",
      notification_consent: false,
    });
  }
});
it("validates destinations without asserting ownership", () => {
  expect(validMobile("+91 9000001234")).toBe(true);
  expect(validMobile("+91 0000001234")).toBe(false);
  expect(validEmail("guest@example.org")).toBe(true);
  expect(validEmail("guest@invalid")).toBe(false);
  for (const channel of ["sms", "email"] as const)
    expect(
      preferences({ channel, destination: "bad", consent: true }, "en"),
    ).toBeNull();
});
it("corrects the canonical draft and collects newly missing details", async () => {
  const api = createMockCitizenApi();
  const first = await api.sendMessage(turn("Garbage collection missed"));
  expect(first.missing_fields).toEqual(["location", "duration"]);
  const located = await api.sendMessage(turn("Square", first));
  const done = await api.sendMessage(turn("2 days", located));
  const review = await api.sendMessage(contactTurn(done, phone));
  expect(review.verification).toEqual({ phone: "unverified" });
  expect(review.draft).not.toHaveProperty("phone");
  const html = renderToStaticMarkup(
    <Summary session={review} t={translator("en")} />,
  );
  expect(html).toContain("Square");
  expect(html).toContain("1234");
  expect(html).not.toContain(phone.phone);
  const corrected = await api.sendMessage(
    turn("Road damage", review, { ...version(review), field: "description" }),
  );
  expect(corrected.revision).toBe(review.revision + 1);
  expect(corrected.missing_fields).toEqual(["road", "damage"]);
  expect(corrected.draft).not.toHaveProperty("duration");
  await expect(
    api.confirmGrievance(first.session_id, confirm(corrected)),
  ).rejects.toMatchObject({ code: "DRAFT_INCOMPLETE" });
  const road = await api.sendMessage(turn("Demo road", corrected));
  const ready = await api.sendMessage(turn("Large pothole", road));
  expect(ready.ready_for_confirmation).toBe(true);
  expect(ready.draft.damage).toBe("Large pothole");
  expect(ready.contact).toEqual(phone);
  await expect(
    api.confirmGrievance(first.session_id, confirm(review)),
  ).rejects.toMatchObject({ code: "STALE_DRAFT" });
});
it("versions contact changes and drops a destination when consent is withdrawn", async () => {
  const api = createMockCitizenApi();
  const start = await api.sendMessage(turn("Broken lamp"));
  const ready = await api.sendMessage(turn("Square", start));
  for (const invalid of [
    { ...phone, phone: "123" },
    { ...email, email: "bad" },
  ])
    await expect(
      api.sendMessage(contactTurn(ready, invalid)),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  const review = await api.sendMessage(contactTurn(ready, email));
  expect(review.contact).toEqual(email);
  expect(review.verification).toEqual({ email: "unverified" });
  const revised = await api.sendMessage(
    contactTurn(review, { ...email, notification_consent: false }),
  );
  expect(revised.contact).toEqual(preferences(manual, "en"));
  expect(revised.revision).toBe(review.revision + 1);
  await expect(
    api.confirmGrievance(start.session_id, confirm(review)),
  ).rejects.toMatchObject({ code: "STALE_DRAFT" });
});
it("recovers a lost receipt, deduplicates concurrent retries and scopes access per case", async () => {
  const api = createMockCitizenApi();
  const make = async (text: string) => {
    const first = await api.sendMessage(turn(text));
    const ready = await api.sendMessage(turn("Square", first));
    return api.sendMessage(contactTurn(ready, preferences(manual, "en")!));
  };
  const [a, b] = await Promise.all([
    make("/retry Broken lamp"),
    make("Another lamp"),
  ]);
  const payload = confirm(a);
  const submit = () => api.confirmGrievance(a.session_id, payload);
  await expect(submit()).rejects.toMatchObject({
    code: "NETWORK_ERROR",
    retryable: true,
  });
  const [one, two, other] = await Promise.all([
    submit(),
    submit(),
    api.confirmGrievance(b.session_id, confirm(b)),
  ]);
  expect(one).toEqual(two);
  expect(one.grievance_id).not.toBe(other.grievance_id);
  expect(one.demo_recovery_code).not.toBe(other.demo_recovery_code);
  expect(one.submitted_at).toBeTruthy();
  await expect(
    api.confirmGrievance(a.session_id, { ...payload, revision: 1 }),
  ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  const access = {
    method: "recovery_code" as const,
    recovery_code: one.demo_recovery_code!,
  };
  await expect(
    api.getGrievance(other.grievance_id, access),
  ).rejects.toMatchObject({ code: "INVALID_TRACKING_ACCESS" });
  expect((await api.getGrievance(one.grievance_id, access)).description).toBe(
    a.draft.description,
  );
});
it("refreshes a changed schema and requires a new confirmation", async () => {
  const api = createMockCitizenApi();
  const first = await api.sendMessage(turn("/stale Broken lamp"));
  const ready = await api.sendMessage(turn("Square", first));
  const review = await api.sendMessage(
    contactTurn(ready, preferences(manual, "en")!),
  );
  await expect(
    api.confirmGrievance(first.session_id, confirm(review)),
  ).rejects.toMatchObject({ code: "STALE_DRAFT" });
  const refreshed = await api.getSession(first.session_id);
  expect(refreshed.schema_version).toBe("v2");
  expect(refreshed.revision).toBeGreaterThan(review.revision);
  expect(
    (await api.confirmGrievance(first.session_id, confirm(refreshed))).status,
  ).toBe("submitted");
});
