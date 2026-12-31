import { demoCases, demoAccess } from "./demoCases";
import {
  CitizenApiError,
  type CitizenApi,
  type Session,
  type Receipt,
  type Grievance,
} from "./contracts";

import { mockDraft, categories } from "./mockDraft";

export function createMockCitizenApi(): CitizenApi {
  const sessions = new Map<string, Session>();
  const messages = new Map<string, { input: string; result: Session }>();
  const submissions = new Map<string, { input: string; result: Receipt }>();
  const submitted = new Set<string>();
  const recoveryCodes = new Map(
    demoAccess.map(({ reference, code }) => [reference, code]),
  );
  const cases = new Map<string, Grievance>();
  const feedbackTokens = new Map<string, { id: string; used: boolean }>();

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
        payload.location,
        payload.update,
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
      const result = mockDraft(payload, id, prior, messages.size + 1);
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
      await new Promise((resolve) => setTimeout(resolve, 200));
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
      // Opt-in simulations exercise stale schemas and lost receipts in development.
      const description = String(session.draft.description);
      if (description.startsWith("/stale ") && schema_version === "v1") {
        sessions.set(id, {
          ...session,
          schema_version: "v2",
          revision: revision + 1,
        });
        fail("STALE_DRAFT");
      }
      const grievance_id =
        "DEMO-GRV-" + String(submissions.size + 1).padStart(3, "0");
      const result = {
        simulated: true,
        grievance_id,
        status: "submitted",
        submitted_at: new Date().toISOString(),
        demo_recovery_code: "SIM-" + crypto.randomUUID(),
        message: "Simulation only. No municipal registration occurred.",
      };
      recoveryCodes.set(grievance_id, result.demo_recovery_code);
      cases.set(grievance_id, {
        simulated: true,
        grievance_id,
        description,
        category: String(session.draft.category),
        department: null,
        status: "registered",
        registered_at: result.submitted_at,
        timeline: [
          {
            event_id: "registration-" + grievance_id,
            occurred_at: result.submitted_at,
            status: "registered",
          },
        ],
      });
      submissions.set(client_submission_id, { input, result });
      submitted.add(id);
      sessions.set(id, {
        ...session,
        ready_for_confirmation: false,
        response_text: result.message,
      });
      if (description.startsWith("/retry ")) fail("NETWORK_ERROR");
      return { ...result };
    },
    async getCategories() {
      return {
        simulated: true,
        items: [...categories],
        total: categories.length,
        page: 1,
        page_size: categories.length,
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
      const grant = feedbackTokens.get(token);
      const record = grant && cases.get(grant.id);
      if (
        !grant ||
        grant.used ||
        !record ||
        typeof payload.resolved !== "boolean"
      )
        fail("INVALID_FEEDBACK_TOKEN");
      if (record.status !== "resolved") fail("FEEDBACK_NOT_ELIGIBLE");
      if (!payload.resolved && !payload.comment?.trim())
        fail("VALIDATION_ERROR");
      grant.used = true;
      const eventAt = new Date().toISOString();
      record.status = payload.resolved ? "resolved" : "in progress";
      record.timeline.push({
        event_id: "feedback-" + crypto.randomUUID(),
        occurred_at: eventAt,
        status: payload.resolved ? "resolved" : "reopened",
        note: payload.resolved
          ? "Feedback accepted (simulation)."
          : "Dispute received (simulation).",
      });
      if (!payload.resolved) {
        record.escalation_level = (record.escalation_level ?? 0) + 1;
        record.department_updates = [
          ...(record.department_updates ?? []),
          {
            update_id: "feedback-update-" + crypto.randomUUID(),
            occurred_at: eventAt,
            text: "Dispute received for review (simulation).",
          },
        ];
      }
      return { simulated: true, accepted: true };
    },
  };
}
