import { afterEach, expect, it, vi } from "vitest";
import { createMockCitizenApi } from "../api/mockCitizenApi";
import type { Confirmation, Message } from "../api/contracts";

const message: Message = {
  session_id: null,
  message_id: crypto.randomUUID(),
  language: "en",
  channel: "web",
  text: "No water",
  attachments: [],
};
const confirmation: Confirmation = {
  revision: 3,
  schema_version: "v1",
  confirmed: true,
  client_submission_id: crypto.randomUUID(),
};

async function load(mock: boolean) {
  vi.resetModules();
  vi.stubEnv("VITE_USE_MOCK_API", String(mock));
  vi.stubEnv("VITE_API_BASE_URL", mock ? "" : "http://localhost:8000/api/");
  return import("../api/citizenApi");
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("recovers a draft, checks review and returns one simulated case per submission", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const api = await load(true);
  const first = await api.sendMessage(message);
  const id = first.session_id;
  expect(first).toMatchObject({
    simulated: true,
    revision: 1,
    missing_fields: ["location", "duration"],
    ready_for_confirmation: false,
    draft: { description: message.text, location: null },
  });
  expect(await api.sendMessage(message)).toEqual(first);
  await expect(
    api.sendMessage({ ...message, text: "different" }),
  ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  first.ready_for_confirmation = true;
  await expect(
    api.confirmGrievance(id, { ...confirmation, revision: 1 }),
  ).rejects.toMatchObject({
    code: "DRAFT_INCOMPLETE",
    fields: ["location", "duration"],
  });
  const located = await api.sendMessage({
    ...message,
    session_id: id,
    message_id: crypto.randomUUID(),
    text: "Demo Square",
  });
  expect(located.missing_fields).toEqual(["duration"]);
  const ready = await api.sendMessage({
    ...message,
    session_id: id,
    message_id: crypto.randomUUID(),
    text: "Two days",
  });
  expect(ready).toMatchObject({
    draft: { description: message.text, location: "Demo Square" },
    revision: 3,
    missing_fields: [],
    ready_for_confirmation: true,
  });
  expect(await api.getSession(id)).toEqual(ready);
  for (const change of [{ revision: 1 }, { schema_version: "v0" }]) {
    await expect(
      api.confirmGrievance(id, { ...confirmation, ...change }),
    ).rejects.toMatchObject({ code: "STALE_DRAFT" });
  }
  await expect(
    api.confirmGrievance(id, {
      ...confirmation,
      confirmed: false,
    } as unknown as Confirmation),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  const receipt = await api.confirmGrievance(id, confirmation);
  expect(receipt).toMatchObject({
    simulated: true,
    grievance_id: "DEMO-GRV-001",
  });
  expect(await api.confirmGrievance(id, confirmation)).toEqual(receipt);
  await expect(
    api.confirmGrievance("other", confirmation),
  ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  await expect(
    api.confirmGrievance(id, {
      ...confirmation,
      client_submission_id: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ code: "ALREADY_SUBMITTED" });
  await expect(api.getGrievance(receipt.grievance_id)).rejects.toMatchObject({
    code: "INVALID_TRACKING_ACCESS",
  });
  expect(
    await api.getGrievance(receipt.grievance_id, {
      method: "recovery_code",
      recovery_code: receipt.demo_recovery_code!,
    }),
  ).toMatchObject({
    simulated: true,
    status: "registered",
  });
  expect(await api.getCategories()).toMatchObject({
    simulated: true,
    items: ["Water Supply", "Road damage", "Garbage collection", "Other"],
  });
  const ack = { simulated: true, accepted: true };
  expect(
    await api.submitEvidence(receipt.grievance_id, { attachment_id: "demo" }),
  ).toEqual(ack);
  await expect(
    api.submitFeedback("demo", { resolved: false }),
  ).rejects.toMatchObject({ code: "INVALID_FEEDBACK_TOKEN" });
  expect(fetch).not.toHaveBeenCalled();
});

it("simulates failures without persisting data", async () => {
  const api = createMockCitizenApi();
  await expect(
    api.sendMessage({ ...message, text: "/network-error" }),
  ).rejects.toMatchObject({ code: "NETWORK_ERROR", retryable: true });
  await expect(
    api.sendMessage({ ...message, text: " " }),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR", retryable: false });
  await expect(api.getSession("unknown")).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  await expect(api.getGrievance("unknown")).rejects.toMatchObject({
    code: "INVALID_TRACKING_ACCESS",
  });
});

it("uses the configured shared transport for the six remaining HTTP routes", async () => {
  const api = await load(false);
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const draft = {
    session_id: "a/b",
    response_text: "Review",
    draft: { custom_fields: {} },
    missing_fields: [],
    revision: 2,
    schema_version: "v1",
    ready_for_confirmation: true,
    correlation_id: "req",
  };
  const evidence = { attachment_id: "demo" };
  const feedback = { resolved: false };
  const routes: [string, unknown, () => Promise<unknown>, unknown?][] = [
    ["intake/messages", draft, () => api.sendMessage(message), message],
    ["intake/sessions/a%2Fb", draft, () => api.getSession("a/b")],
    [
      "intake/sessions/a%2Fb/confirm",
      { grievance_id: "g", status: "pending", message: "Pending" },
      () => api.confirmGrievance("a/b", confirmation),
      confirmation,
    ],
    [
      "categories",
      { items: [], total: 0, page: 1, page_size: 10 },
      api.getCategories,
    ],
    [
      "grievances/g/evidence",
      { accepted: true },
      () => api.submitEvidence("g", evidence),
      evidence,
    ],
    [
      "feedback/demo%3F",
      { accepted: false },
      () => api.submitFeedback("demo?", feedback),
      feedback,
    ],
  ];
  for (const [path, body, invoke, payload] of routes) {
    fetch.mockResolvedValueOnce(Response.json(body));
    expect(await invoke()).toEqual(body);
    expect(fetch).toHaveBeenLastCalledWith(
      "http://localhost:8000/api/" + path,
      payload
        ? {
            method: "POST",
            body: JSON.stringify(payload),
            headers: { "Content-Type": "application/json" },
          }
        : { method: "GET" },
    );
  }
});

it("rejects malformed replies and preserves structured errors without falling back to fixtures", async () => {
  const api = await load(false);
  const error = {
    code: "STALE_DRAFT",
    message: "Review again",
    fields: { revision: "Refresh" },
    retryable: false,
    correlation_id: "demo",
  };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(error, { status: 409 }))
    .mockResolvedValueOnce(new Response("private", { status: 503 }))
    .mockResolvedValueOnce(new Response("invalid"))
    .mockResolvedValueOnce(Response.json({}))
    .mockRejectedValueOnce(new Error("private"));
  vi.stubGlobal("fetch", fetch);
  await expect(api.confirmGrievance("s", confirmation)).rejects.toMatchObject({
    ...error,
    status: 409,
  });
  await expect(api.getCategories()).rejects.toMatchObject({
    code: "HTTP_ERROR",
    message: "Citizen request failed.",
    retryable: true,
  });
  await expect(api.getCategories()).rejects.toMatchObject({
    code: "INVALID_RESPONSE",
  });
  await expect(api.sendMessage(message)).rejects.toMatchObject({
    code: "INVALID_RESPONSE",
  });
  await expect(api.getCategories()).rejects.toMatchObject({
    code: "NETWORK_ERROR",
    message: "Unable to reach the service.",
    retryable: true,
  });
  vi.stubEnv("VITE_API_BASE_URL", "");
  await expect(api.getCategories()).rejects.toMatchObject({
    code: "CONFIG_ERROR",
  });
});

it("rejects reference-only, incorrect, mismatched and unverified tracking access uniformly", async () => {
  const api = await load(true);
  const denied = { code: "INVALID_TRACKING_ACCESS", retryable: false };
  const access = {
    method: "recovery_code",
    recovery_code: "SAMPLE-42",
  } as const;
  await expect(api.getGrievance("DEMO-1042")).rejects.toMatchObject(denied);
  await expect(
    api.getGrievance("DEMO-1042", { ...access, recovery_code: "wrong" }),
  ).rejects.toMatchObject(denied);
  await expect(api.getGrievance("DEMO-1038", access)).rejects.toMatchObject(
    denied,
  );
  await expect(api.getGrievance("unknown", access)).rejects.toMatchObject(
    denied,
  );
  await expect(
    api.getGrievance("DEMO-1042", { method: "verified_account" }),
  ).rejects.toMatchObject(denied);
  const result = await api.getGrievance("DEMO-1042", access);
  expect(result.grievance_id).toBe("DEMO-1042");
  expect(JSON.stringify(result)).not.toContain(access.recovery_code);
});
it("blocks HTTP tracking until backend authorization exists", async () => {
  const api = await load(false);
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const blocked = { code: "TRACKING_UNAVAILABLE" };
  await expect(api.getGrievance("g")).rejects.toMatchObject(blocked);
  await expect(
    api.getGrievance("g", {
      method: "recovery_code",
      recovery_code: "SAMPLE-42",
    }),
  ).rejects.toMatchObject(blocked);
  await expect(
    api.getGrievance("g", { method: "verified_account" }),
  ).rejects.toMatchObject(blocked);
  expect(fetch).not.toHaveBeenCalled();
});
it("creates distinct guest sessions and rejects invented session IDs", async () => {
  const api = await load(true);
  const first = await api.sendMessage(message);
  const second = await api.sendMessage({
    ...message,
    message_id: crypto.randomUUID(),
  });
  expect(first.session_id).not.toBe(second.session_id);
  expect(await api.getSession(first.session_id)).toEqual(first);
  await expect(
    api.sendMessage({
      ...message,
      message_id: crypto.randomUUID(),
      session_id: "made-up",
    }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
});
