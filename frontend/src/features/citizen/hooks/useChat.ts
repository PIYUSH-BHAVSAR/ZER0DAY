import { useRef, useState } from "react";
import { confirmGrievance, getSession, sendMessage } from "../api/citizenApi";
import {
  CitizenApiError,
  type Confirmation,
  type ContactPreferences,
  type Message,
  type AttachmentRef,
  type DeviceLocation,
  type Receipt,
  type Session,
} from "../api/contracts";
import { manual } from "../contact";
import { useMockApi } from "../api/config";
import { translator, type Language } from "../i18n/labels";

type Turn = { message: Message; reply?: string };
type Stage = "collecting" | "contact" | "review" | "submitting" | "registered";
type Warning = "stale" | "uncertain" | "refreshFailed" | "saveFailed";

export function useChat(language: Language) {
  const [choice, setChoice] = useState(manual);
  const [session, setSession] = useState<Session>();
  const [stage, setStage] = useState<Stage>("collecting");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);
  const [location, setLocation] = useState<DeviceLocation>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<Message>();
  const [editing, setEditing] = useState("");
  const [receipt, setReceipt] = useState<Receipt>();
  const [warning, setWarning] = useState<Warning>();
  const [attempt, setAttempt] = useState<Confirmation>();
  const busy = useRef(false);
  const generation = useRef(0);
  const active = !!(turns.length || text || session);
  const locked = !!attempt || stage === "submitting";

  function reset() {
    if (locked) return false;
    if (active && !receipt && !window.confirm(translator(language)("discard")))
      return false;
    generation.current++;
    busy.current = false;
    setLoading(false);
    setSession(undefined);
    setChoice(manual);
    setText("");
    setAttachments([]);
    setLocation(undefined);
    setFailed(undefined);
    setTurns([]);
    setEditing("");
    setReceipt(undefined);
    setWarning(undefined);
    setStage("collecting");
    return true;
  }
  function accept(next: Session) {
    setSession(next);
    setChoice(manual);
    setEditing("");
    setFailed(undefined);
    setText("");
    setAttachments([]);
    setLocation(undefined);
    setStage(
      !next.ready_for_confirmation
        ? "collecting"
        : next.contact
          ? "review"
          : "contact",
    );
  }
  async function refresh(id: string) {
    const token = generation.current;
    try {
      const next = await getSession(id);
      if (token !== generation.current) return;
      accept(next);
      setWarning("stale");
    } catch {
      if (token === generation.current) setWarning("refreshFailed");
    }
  }
  async function retryRefresh() {
    if (!session || busy.current || warning !== "refreshFailed") return;
    const token = generation.current;
    busy.current = true;
    setLoading(true);
    await refresh(session.session_id);
    if (token === generation.current) {
      busy.current = false;
      setLoading(false);
    }
  }
  function edit(field: string) {
    if (locked || busy.current || receipt) return;
    setFailed(undefined);
    setWarning(undefined);
    setEditing(field);
    setText("");
    setStage(field === "contact" ? "contact" : "collecting");
  }
  async function send(contact?: ContactPreferences) {
    if (
      !useMockApi ||
      busy.current ||
      locked ||
      receipt ||
      (!contact &&
        !text.trim() &&
        !(editing === "media" && (attachments.length || location)))
    )
      return;
    const token = generation.current;
    const update: Message["update"] =
      session && (contact || editing)
        ? {
            revision: session.revision,
            schema_version: session.schema_version,
            ...(contact ? { contact } : { field: editing }),
          }
        : undefined;
    const message: Message =
      !contact && failed?.text === text
        ? failed
        : {
            session_id: session?.session_id ?? null,
            message_id: crypto.randomUUID(),
            language,
            channel: "web",
            attachments: [],
            location: undefined,
            text: contact ? "contact_preferences" : text,
            update,
          };
    if (!contact && !failed) {
      message.attachments = attachments;
      message.location = location;
    }
    busy.current = true;
    setLoading(true);
    setWarning(undefined);
    setFailed(undefined);
    if (!contact) {
      setText("");
      setTurns([...turns, { message }]);
    }
    try {
      const result = await sendMessage(message);
      if (token !== generation.current) return;
      accept(result);
      if (!contact)
        setTurns([...turns, { message, reply: result.response_text }]);
    } catch (error) {
      if (token !== generation.current) return;
      setTurns(turns);
      if (
        session &&
        error instanceof CitizenApiError &&
        error.code === "STALE_DRAFT"
      )
        await refresh(session.session_id);
      else if (contact) setWarning("saveFailed");
      else {
        setText(message.text);
        setFailed(message);
      }
    } finally {
      if (token === generation.current) {
        busy.current = false;
        setLoading(false);
      }
    }
  }
  async function submit() {
    if (
      !useMockApi ||
      busy.current ||
      stage !== "review" ||
      !session?.ready_for_confirmation ||
      !session.contact ||
      receipt
    )
      return;
    busy.current = true;
    const payload = attempt ?? {
      confirmed: true,
      revision: session.revision,
      schema_version: session.schema_version,
      client_submission_id: crypto.randomUUID(),
    };
    setAttempt(payload);
    setStage("submitting");
    setWarning(undefined);
    try {
      const result = await confirmGrievance(session.session_id, payload);
      setReceipt(result);
      setAttempt(undefined);
      setStage("registered");
    } catch (error) {
      setStage("review");
      if (
        error instanceof CitizenApiError &&
        ["STALE_DRAFT", "DRAFT_INCOMPLETE"].includes(error.code)
      ) {
        await refresh(session.session_id);
        setAttempt(undefined);
      } else setWarning("uncertain");
    } finally {
      busy.current = false;
    }
  }
  return {
    choice,
    setChoice,
    retryRefresh,
    turns,
    text,
    attachments,
    setAttachments,
    location,
    setLocation,
    setText,
    loading,
    failed,
    send,
    reset,
    session,
    stage,
    editing,
    edit,
    submit,
    receipt,
    warning,
    locked,
    active,
  };
}
