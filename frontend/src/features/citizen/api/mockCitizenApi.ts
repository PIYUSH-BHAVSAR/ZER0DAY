import { demoCases, demoAccess } from "./demoCases";
import {
  CitizenApiError,
  type CitizenApi,
  type Session,
  type Receipt,
  type Grievance,
} from "./contracts";

const category = "Water Supply";

export function createMockCitizenApi(): CitizenApi {
  const sessions = new Map<string, Session>();
  const messages = new Map<string, { input: string; result: Session }>();
  const submissions = new Map<string, { input: string; result: Receipt }>();
  const submitted = new Set<string>();
  const recoveryCodes = new Map(
    demoAccess.map(({ reference, code }) => [reference, code]),
  );
  const cases = new Map<string, Grievance>();

  for (const item of demoCases)
    cases.set(item.grievance_id, { ...item, timeline: [...item.timeline] });

  function fail(code: string, fields: string[] = []): never {
    throw new CitizenApiError(
      code,
      "Simulation only. Request failed.",
      code === "NETWORK_ERROR",
      fields,
      "demo-error",
    );
  }
  function find<T>(records: Map<string, T>, id: string) {
    return records.get(id) ?? fail("NOT_FOUND");
  }

  return {
    async sendMessage(payload) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const { message_id, session_id, text, channel, language, attachments } =
        payload;
      if (!text?.trim() || !message_id?.trim() || session_id === "")
        fail("VALIDATION_ERROR");
      if (text === "/network-error") fail("NETWORK_ERROR");
      const input = JSON.stringify([
        session_id,
        text,
        channel,
        language,
        attachments,
      ]);
      const previous = messages.get(message_id);
      if (previous) {
        if (previous.input !== input) fail("IDEMPOTENCY_CONFLICT");
        return structuredClone(previous.result);
      }
      if (session_id !== null && !sessions.has(session_id)) fail("NOT_FOUND");
      const id = session_id ?? crypto.randomUUID();
      if (submitted.has(id)) fail("ALREADY_SUBMITTED");
      const prior = sessions.get(id);
      const result: Session = {
        simulated: true,
        session_id: id,
        response_text: prior
          ? {
              en: "Simulation: draft ready. Submission is unavailable in this prototype.",
              hi: "डेमो: मसौदा तैयार है। अभी जमा नहीं कर सकते।",
              mr: "नमुना: मसुदा तयार आहे. सध्या सादर करता येणार नाही.",
            }[language]
          : {
              en: "Simulation: please provide your locality or nearest landmark.",
              hi: "डेमो: अपना इलाका या पास की कोई पहचान बताएं।",
              mr: "नमुना: तुमचा परिसर किंवा जवळची खूण सांगा.",
            }[language],
        draft: prior
          ? { ...prior.draft, location: text }
          : { description: text, category, location: null },
        missing_fields: prior ? [] : ["location"],
        ready_for_confirmation: !!prior,
        revision: (prior?.revision ?? 0) + 1,
        schema_version: "v1",
        correlation_id: "demo-request-" + (messages.size + 1),
      };
      sessions.set(id, result);
      messages.set(message_id, { input, result });
      return structuredClone(result);
    },
    async getSession(id) {
      return structuredClone(find(sessions, id));
    },
    async confirmGrievance(
      id,
      { confirmed, revision, schema_version, client_submission_id },
    ) {
      if (confirmed !== true || !client_submission_id?.trim())
        fail("VALIDATION_ERROR");
      const input = JSON.stringify([id, revision, schema_version]);
      const previous = submissions.get(client_submission_id);
      if (previous) {
        if (previous.input !== input) fail("IDEMPOTENCY_CONFLICT");
        return { ...previous.result };
      }
      const session = find(sessions, id);
      if (submitted.has(id)) fail("ALREADY_SUBMITTED");
      if (!session.ready_for_confirmation)
        fail("DRAFT_INCOMPLETE", [...session.missing_fields]);
      if (
        session.revision !== revision ||
        session.schema_version !== schema_version
      )
        fail("STALE_DRAFT");
      const grievance_id =
        "DEMO-GRV-" + String(submissions.size + 1).padStart(3, "0");
      const result = {
        simulated: true,
        grievance_id,
        status: "submitted",
        demo_recovery_code: "SIM-" + crypto.randomUUID(),
        message: "Simulation only. No municipal registration occurred.",
      };
      recoveryCodes.set(grievance_id, result.demo_recovery_code);
      cases.set(grievance_id, {
        simulated: true,
        grievance_id,
        description: String(session.draft.description),
        category,
        department: "Demo Water Department",
        status: "assigned",
        timeline: [],
      });
      submissions.set(client_submission_id, { input, result });
      submitted.add(id);
      sessions.set(id, {
        ...session,
        ready_for_confirmation: false,
        response_text: result.message,
      });
      return { ...result };
    },
    async getCategories() {
      return {
        simulated: true,
        items: [category],
        total: 1,
        page: 1,
        page_size: 1,
      };
    },
    async getGrievance(id, access) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (
        access?.method !== "recovery_code" ||
        !access.recovery_code ||
        recoveryCodes.get(id) !== access.recovery_code
      ) {
        fail("INVALID_TRACKING_ACCESS");
      }
      return structuredClone(find(cases, id));
    },
    async submitEvidence(id, payload) {
      find(cases, id);
      if (!payload.attachment_id?.trim())
        fail("VALIDATION_ERROR", ["attachment_id"]);
      return { simulated: true, accepted: true };
    },
    async submitFeedback(token, payload) {
      if (!token.trim() || typeof payload.resolved !== "boolean")
        fail("VALIDATION_ERROR");
      return { simulated: true, accepted: true };
    },
  };
}
