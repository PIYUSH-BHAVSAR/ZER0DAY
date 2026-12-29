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
  revision: 2,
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
    missing_fields: ["location"],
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
  ).rejects.toMatchObject({ code: "DRAFT_INCOMPLETE", fields: ["location"] });
  const ready = await api.sendMessage({
    ...message,
    session_id: id,
    message_id: crypto.randomUUID(),
    text: "Demo Square",
  });
  expect(ready).toMatchObject({
    draft: { description: message.text, location: "Demo Square" },
    revision: 2,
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
  expect(await api.getGrievance(receipt.grievance_id)).toMatchObject({
    simulated: true,
    status: "assigned",
  });
  expect(await api.getCategories()).toMatchObject({
    simulated: true,
    items: ["Water Supply"],
  });
  const ack = { simulated: true, accepted: true };
  expect(
    await api.submitEvidence(receipt.grievance_id, { attachment_id: "demo" }),
  ).toEqual(ack);
  expect(await api.submitFeedback("demo", { resolved: false })).toEqual(ack);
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
    code: "NOT_FOUND",
  });
});

it("uses the configured shared transport for all seven proposed routes", async () => {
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
      "grievances/g",
      {
        grievance_id: "g",
        description: "Example",
        status: "pending",
        category: null,
        department: null,
        timeline: [],
      },
      () => api.getGrievance("g"),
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
