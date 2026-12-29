import { request } from "../../../shared/api/client";
import { useMockApi } from "./config";
import { CitizenApiError, type CitizenApi } from "./contracts";
import { createMockCitizenApi } from "./mockCitizenApi";

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function text(value: unknown): value is string {
  return typeof value === "string" && !!value.trim();
}
function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(text);
}
function fields(value: unknown): value is string[] | Record<string, string> {
  return strings(value) || (object(value) && Object.values(value).every(text));
}

async function backendError(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  const status = response.status;
  return new CitizenApiError(
    object(body) && text(body.code) ? body.code : "HTTP_ERROR",
    object(body) && text(body.code) && text(body.message)
      ? body.message
      : "Citizen request failed.",
    object(body) && typeof body.retryable === "boolean"
      ? body.retryable
      : status === 429 || status >= 500,
    object(body) && fields(body.fields) ? body.fields : [],
    object(body) && text(body.correlation_id) ? body.correlation_id : undefined,
    status,
  );
}

function segment(id: string) {
  if (!text(id) || id === "." || id === "..")
    throw new CitizenApiError("VALIDATION_ERROR", "Invalid identifier.");
  return encodeURIComponent(id);
}

async function call<T>(
  path: string,
  valid: (data: Record<string, unknown>) => boolean,
  payload?: unknown,
): Promise<T> {
  if (!import.meta.env.VITE_API_BASE_URL)
    throw new CitizenApiError("CONFIG_ERROR", "Set VITE_API_BASE_URL.");
  const init: RequestInit =
    payload === undefined
      ? { method: "GET" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        };
  let response: Response;
  try {
    response = await request(path, init);
  } catch (error) {
    if (error instanceof Error && error.cause instanceof Response)
      throw await backendError(error.cause);
    throw new CitizenApiError(
      "NETWORK_ERROR",
      "Unable to reach the service.",
      true,
    );
  }
  const data: unknown = await response.json().catch(() => null);
  if (!object(data) || !valid(data))
    throw new CitizenApiError(
      "INVALID_RESPONSE",
      "Unexpected citizen response.",
    );
  return data as T;
}

function session(data: Record<string, unknown>) {
  return (
    text(data.session_id) &&
    text(data.response_text) &&
    object(data.draft) &&
    strings(data.missing_fields) &&
    text(data.schema_version) &&
    Number.isSafeInteger(data.revision) &&
    typeof data.ready_for_confirmation === "boolean" &&
    text(data.correlation_id)
  );
}
const acknowledgement = (data: Record<string, unknown>) =>
  typeof data.accepted === "boolean";

const realApi: CitizenApi = {
  sendMessage: (payload) => call("intake/messages", session, payload),
  async getSession(id) {
    return call(
      "intake/sessions/" + segment(id),
      (data) => session(data) && data.session_id === id,
    );
  },
  async confirmGrievance(id, payload) {
    if (payload.confirmed !== true || !text(payload.client_submission_id))
      throw new CitizenApiError(
        "VALIDATION_ERROR",
        "Explicit confirmation and a submission ID are required.",
      );
    return call(
      "intake/sessions/" + segment(id) + "/confirm",
      (data) =>
        text(data.grievance_id) && text(data.status) && text(data.message),
      payload,
    );
  },
  getCategories: () =>
    call(
      "categories",
      (data) =>
        strings(data.items) &&
        [data.page, data.page_size, data.total].every(Number.isSafeInteger),
    ),
  async getGrievance(id) {
    return call(
      "grievances/" + segment(id),
      (data) =>
        data.grievance_id === id &&
        text(data.status) &&
        typeof data.description === "string" &&
        (data.category === null || text(data.category)) &&
        (data.department === null || text(data.department)) &&
        Array.isArray(data.timeline),
    );
  },
  async submitEvidence(id, payload) {
    return call(
      "grievances/" + segment(id) + "/evidence",
      acknowledgement,
      payload,
    );
  },
  async submitFeedback(token, payload) {
    return call("feedback/" + segment(token), acknowledgement, payload);
  },
};

export const {
  sendMessage,
  getSession,
  confirmGrievance,
  getCategories,
  getGrievance,
  submitEvidence,
  submitFeedback,
} = useMockApi ? createMockCitizenApi() : realApi;
