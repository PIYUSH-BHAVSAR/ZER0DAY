import { ensureCitizenSession, request } from "../../../shared/api/client";
import { useMockApi } from "./config";
import { CitizenApiError, type CitizenApi } from "./contracts";
import { createMockCitizenApi } from "./mockCitizenApi";

export type EmergencyContact = {
  label: string;
  number: string;
  href: string;
  source: string;
};
export type IntakeRouteResult = {
  intent: "emergency" | "information" | "complaint";
  message: string | null;
  contacts: EmergencyContact[];
};

export async function routeIntake(
  messageText: string,
  language: "en" | "hi" | "mr",
) {
  let response: Response;
  try {
    response = await request("intake/route", {
      method: "POST",
      body: JSON.stringify({ text: messageText, language, emergency_only: true }),
    });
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
  if (
    !object(data) ||
    !["emergency", "information", "complaint"].includes(String(data.intent)) ||
    !(data.message === null || typeof data.message === "string") ||
    !Array.isArray(data.contacts) ||
    !data.contacts.every(
      (contact) =>
        object(contact) &&
        text(contact.label) &&
        text(contact.number) &&
        contact.href === `tel:${contact.number}` &&
        text(contact.source),
    )
  )
    throw new CitizenApiError(
      "INVALID_RESPONSE",
      "Unexpected citizen response.",
    );
  return data as IntakeRouteResult;
}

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
    await ensureCitizenSession();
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
  if (
    object(data) &&
    typeof data.assistant_message === "string" &&
    typeof data.schema_version === "number"
  ) {
    const draft = object(data.draft) ? data.draft : {};
    data.response_text = data.assistant_message;
    data.ready_for_confirmation = data.ready_to_confirm;
    data.schema_version = String(data.schema_version);
    data.review_fields = Object.entries(draft)
      .filter(
        ([key, value]) =>
          value !== null &&
          typeof value === "string" &&
          key !== "original_text",
      )
      .map(([key, value]) => ({
        key,
        label: key.replaceAll("_", " "),
        editable: true,
        display_value: value,
      }));
  }
  if (
    object(data) &&
    typeof data.reference === "string" &&
    typeof data.message !== "string"
  )
    data.message = "Grievance registered";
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
  sendMessage: (payload) => {
    const {
      session_id,
      message_id,
      channel,
      language,
      text,
      location,
      attachments,
    } = payload;
    return call("intake/messages", session, {
      session_id,
      message_id,
      language,
      channel,
      text: !text.trim() ? null : text,
      location,
      attachments: attachments.map((item) => item.attachment_id),
    });
  },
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
      {
        ...payload,
        schema_version: /^\d+$/.test(payload.schema_version)
          ? Number(payload.schema_version)
          : payload.schema_version,
      },
    );
  },
  getCategories: () =>
    call(
      "categories",
      (data) =>
        strings(data.items) &&
        [data.page, data.page_size, data.total].every(Number.isSafeInteger),
    ),
  async getGrievance() {
    // No approved way to exchange a credential or establish ownership yet.
    throw new CitizenApiError(
      "TRACKING_UNAVAILABLE",
      "Private tracking is unavailable.",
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
