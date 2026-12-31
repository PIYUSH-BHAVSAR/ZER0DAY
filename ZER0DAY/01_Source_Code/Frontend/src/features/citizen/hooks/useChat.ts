import { useEffect, useRef, useState } from "react";
import {
  confirmGrievance,
  getSession,
  routeIntake,
  sendMessage,
  type EmergencyContact,
} from "../api/citizenApi";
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
import {
  allowedDraftFields,
  localStore,
  type LocalDraft,
  type QueuedSubmission,
} from "../offline/storage";
import { cancelPending, syncConfirmed } from "../offline/sync";

type Turn = { message: Message; reply?: string; contacts?: EmergencyContact[] };
type Stage = "collecting" | "contact" | "review" | "submitting" | "registered";
type Warning =
  | "stale"
  | "uncertain"
  | "refreshFailed"
  | "saveFailed"
  | "offlineDraft"
  | "saveBeforeQueue";

export function useChat(language: Language, online = true) {
  const [choice, setChoice] = useState(manual);
  const [session, setSession] = useState<Session>();
  const [stage, setStage] = useState<Stage>("collecting");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<AttachmentRef[]>([]);
  const [location, setLocation] = useState<DeviceLocation>();
  const [localLocation, setLocalLocation] = useState<DeviceLocation>();
  const [photos, setPhotos] = useState<{ file: File; ref: AttachmentRef }[]>(
    [],
  );
  const [audio, setAudio] = useState<Blob>();
  const [localDraft, setLocalDraft] = useState<LocalDraft>();
  const [queued, setQueued] = useState<QueuedSubmission>();
  const [localStatus, setLocalStatus] = useState<
    | "idle"
    | "saved"
    | "saving"
    | "failed"
    | "reconnecting"
    | "pending"
    | "review_needed"
  >("idle");
  const [localConsent, setLocalConsent] = useState(false);
  const [resumedLocal, setResumedLocal] = useState(false);
  const [syncTick, setSyncTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<Message>();
  const [editing, setEditing] = useState("");
  const [receipt, setReceipt] = useState<Receipt>();
  const [warning, setWarning] = useState<Warning>();
  const [attempt, setAttempt] = useState<Confirmation>();
  const busy = useRef(false);
  const generation = useRef(0);
  const localId = useRef<string | undefined>(undefined);
  const queuedSessionId = useRef<string | undefined>(undefined);
  const syncing = useRef(false);
  const onlineRef = useRef(online);
  onlineRef.current = online;
  const saveChain = useRef(Promise.resolve());
  const active = !!(
    turns.length ||
    text ||
    session ||
    photos.length ||
    audio ||
    location
  );
  const locked = !!attempt || stage === "submitting";

  useEffect(() => {
    let mounted = true;
    void Promise.all([localStore.latestDraft(), localStore.queueEntry()])
      .then(([draft, entry]) => {
        if (!mounted) return;
        setLocalDraft(draft);
        localId.current = draft?.local_id;
        setQueued(entry);
        if (entry) setLocalStatus("review_needed");
        else if (draft) setLocalStatus("saved");
      })
      .catch(() => {
        if (mounted) setLocalStatus("failed");
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function saveLocalDraft() {
    const now = new Date().toISOString();
    const draft: LocalDraft = {
      local_id: localId.current ?? crypto.randomUUID(),
      text: text || String(session?.draft.description ?? ""),
      language,
      fields: session
        ? allowedDraftFields(session.draft)
        : (localDraft?.fields ?? {}),
      revision: session?.revision,
      schema_version: session?.schema_version,
      photos,
      location: localLocation,
      audio,
      created_at: localDraft?.created_at ?? now,
      modified_at: now,
    };
    localId.current = draft.local_id;
    setLocalStatus("saving");
    try {
      saveChain.current = saveChain.current
        .catch(() => undefined)
        .then(() => localStore.saveDraft(draft));
      await saveChain.current;
      setLocalDraft(draft);
      setLocalConsent(true);
      setLocalStatus(queued ? "pending" : "saved");
      return draft;
    } catch {
      setLocalStatus("failed");
      return undefined;
    }
  }
  useEffect(() => {
    if (!localConsent || receipt || queued) return;
    const timer = window.setTimeout(() => {
      void saveLocalDraft();
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    localConsent,
    text,
    language,
    session,
    photos,
    location,
    audio,
    receipt,
    queued,
  ]);

  function resumeLocal(): Language | undefined {
    if (!localDraft || locked) return undefined;
    generation.current++;
    setSession(undefined);
    setTurns([]);
    setStage("collecting");
    setText(localDraft.text || localDraft.fields.description || "");
    setLocation(localDraft.location);
    setLocalLocation(localDraft.location);
    const restored = localDraft.photos;
    setPhotos(restored);
    setAttachments(restored.map(({ ref }) => ref));
    setAudio(localDraft.audio);
    setWarning("offlineDraft");
    setResumedLocal(true);
    setLocalConsent(true);
    return localDraft.language;
  }
  async function deleteLocal() {
    try {
      const cancelled = queued ? await cancelPending(queued) : true;
      await saveChain.current.catch(() => undefined);
      if (localId.current) await localStore.deleteDraft(localId.current);
      setLocalDraft(undefined);
      setQueued(cancelled ? undefined : await localStore.queueEntry());
      setLocalConsent(false);
      setResumedLocal(false);
      setLocalStatus(cancelled ? "idle" : "review_needed");
      localId.current = undefined;
      if (cancelled) {
        queuedSessionId.current = undefined;
        setAttempt(undefined);
      }
      return true;
    } catch {
      setLocalStatus("failed");
      return false;
    }
  }
  async function cancelQueue() {
    if (!queued || !(await cancelPending(queued))) return false;
    setQueued(undefined);
    queuedSessionId.current = undefined;
    setAttempt(undefined);
    setLocalStatus(localDraft ? "saved" : "idle");
    return true;
  }
  function retrySync() {
    setSyncTick((value) => value + 1);
  }

  useEffect(() => {
    if (!queued) return;
    if (!online) {
      setLocalStatus("pending");
      return;
    }
    if (
      !useMockApi ||
      !session ||
      queuedSessionId.current !== session.session_id
    ) {
      setLocalStatus("review_needed");
      return;
    }
    if (
      syncing.current ||
      queued.status === "review_needed" ||
      queued.attempts >= 3
    )
      return;
    syncing.current = true;
    setLocalStatus("reconnecting");
    void syncConfirmed(queued, session, {
      online,
      onlineNow: () => onlineRef.current,
      mock: useMockApi,
      getSession,
      confirm: confirmGrievance,
    })
      .then(async (result) => {
        if (typeof result === "object") {
          setReceipt(result.receipt);
          setStage("registered");
          setAttempt(undefined);
          setQueued(undefined);
          setLocalDraft(undefined);
          setLocalConsent(false);
          setResumedLocal(false);
          setPhotos([]);
          setAudio(undefined);
          setLocalLocation(undefined);
          localId.current = undefined;
          queuedSessionId.current = undefined;
          setLocalStatus("idle");
        } else if (result === "review_needed") {
          await localStore.deleteQueue(queued.client_submission_id);
          setQueued(undefined);
          setAttempt(undefined);
          queuedSessionId.current = undefined;
          setLocalStatus("review_needed");
          await refresh(session.session_id);
        } else if (result === "failed") {
          setQueued(await localStore.queueEntry());
          setLocalStatus("failed");
        } else if (result === "busy" || result === "blocked") {
          setLocalStatus("pending");
        }
      })
      .catch(() => setLocalStatus("failed"))
      .finally(() => {
        syncing.current = false;
      });
  }, [online, queued?.client_submission_id, session?.session_id, syncTick]);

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
    setLocalLocation(undefined);
    setPhotos([]);
    setAudio(undefined);
    setFailed(undefined);
    setTurns([]);
    setEditing("");
    setReceipt(undefined);
    setWarning(undefined);
    setStage("collecting");
    setLocalConsent(false);
    setResumedLocal(false);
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
        : !useMockApi || next.contact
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
  async function send(
    contact?: ContactPreferences,
    sharedLocation?: DeviceLocation,
  ) {
    if (
      busy.current ||
      locked ||
      receipt ||
      (!contact &&
        !sharedLocation &&
        !failed?.location &&
        !text.trim() &&
        !attachments.length &&
        !location)
    )
      return;
    if (!online) {
      setWarning("offlineDraft");
      return;
    }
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
      !contact && !sharedLocation && failed?.text === text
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
    if (!contact && (!failed || sharedLocation)) {
      message.attachments = attachments;
      message.location = sharedLocation ?? location;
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
      if (
        !useMockApi &&
        !contact &&
        message.text.trim() &&
        !message.update &&
        !message.attachments.length
      ) {
        const routed = await routeIntake(message.text, language);
        if (routed.intent === "emergency") {
          if (token === generation.current) {
            setTurns([
              ...turns,
              {
                message,
                reply: routed.message ?? "",
                contacts: routed.contacts,
              },
            ]);
          }
          return;
        }
      }
      if (!useMockApi && message.attachments.length) {
        if (!session)
          throw new Error("Start the draft before attaching evidence");
        for (const ref of message.attachments) {
          if (!ref.simulated) continue;
          const photo = photos.find(
            (p) => p.ref.attachment_id === ref.attachment_id,
          );
          if (!photo) throw new Error("Photo unavailable");
          const { json } = await import("../../../shared/api/client");
          const staged = await json<{ attachment_id: string }>(
            "/intake/sessions/" +
              encodeURIComponent(session.session_id) +
              "/attachments",
            { method: "POST", body: photo.file },
          );
          ref.attachment_id = staged.attachment_id;
          ref.simulated = false;
        }
      }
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
      busy.current ||
      stage !== "review" ||
      !session?.ready_for_confirmation ||
      (useMockApi && !session.contact) ||
      (!useMockApi && !online) ||
      queued ||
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
    if (!online) {
      if (!localConsent) {
        setAttempt(undefined);
        setWarning("saveBeforeQueue");
        busy.current = false;
        return;
      }
      const draft = await saveLocalDraft();
      if (!draft) {
        setAttempt(undefined);
        busy.current = false;
        return;
      }
      const entry: QueuedSubmission = {
        client_submission_id: payload.client_submission_id,
        local_id: draft.local_id,
        confirmed: { ...payload },
        revision: payload.revision,
        schema_version: payload.schema_version,
        status: "pending",
        attempts: 0,
        created_at: new Date().toISOString(),
      };
      try {
        await localStore.enqueue(entry);
        queuedSessionId.current = session.session_id;
        setQueued(entry);
        setLocalStatus("pending");
      } catch {
        setLocalStatus("failed");
        setAttempt(undefined);
      }
      busy.current = false;
      return;
    }
    setStage("submitting");
    setWarning(undefined);
    try {
      const result = await confirmGrievance(session.session_id, payload);
      setReceipt(result);
      setAttempt(undefined);
      setStage("registered");
      setPhotos([]);
      setAudio(undefined);
      setLocalLocation(undefined);
      setResumedLocal(false);
      if (localId.current) {
        const id = localId.current;
        try {
          await saveChain.current.catch(() => undefined);
          await localStore.deleteDraft(id);
          localId.current = undefined;
          setLocalDraft(undefined);
          setLocalConsent(false);
          setLocalStatus("idle");
        } catch {
          setLocalStatus("failed");
        }
      }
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
    online,
    localDraft,
    localStatus,
    localConsent,
    resumedLocal,
    queued,
    saveLocalDraft,
    resumeLocal,
    deleteLocal,
    cancelQueue,
    retrySync,
    photos,
    setPhotos,
    audio,
    setAudio,
    setChoice,
    retryRefresh,
    turns,
    text,
    attachments,
    setAttachments,
    location,
    lastLocation: localLocation,
    setLocation(value: DeviceLocation | undefined) {
      setLocation(value);
      setLocalLocation(value);
      if (
        value &&
        !useMockApi &&
        !text.trim() &&
        session?.missing_fields.some(
          (field) =>
            field === "locality" ||
            field === "taluka" ||
            field === "location_confirmation",
        )
      ) {
        void send(undefined, value);
      }
    },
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
