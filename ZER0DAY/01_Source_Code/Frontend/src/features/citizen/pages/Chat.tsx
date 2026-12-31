import { ContactCollection } from "../components/ContactCollection";
import { GrievanceReceipt } from "../components/GrievanceReceipt";
import { GrievanceReview, fieldLabel } from "../components/GrievanceReview";
import { useEffect, useRef, useState } from "react";
import { useCitizen } from "../components/CitizenLayout";
import { Icon } from "../components/Icon";
import { MediaInput } from "../components/MediaInput";
import {
  speechErrorMessage,
  synthesizeSpeech,
  stopSpeech,
} from "../api/speech";
import { useMockApi } from "../api/config";
import { speechMode } from "../api/speech";

export function Chat() {
  const { t, chat, language } = useCitizen();
  const log = useRef<HTMLDivElement>(null);
  const [speechError, setSpeechError] = useState("");
  const [speaking, setSpeaking] = useState(false);
  useEffect(
    () => () => {
      stopSpeech();
    },
    [],
  );
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat.turns]);
  const { stage, session } = chat;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (stage === "contact" || stage === "review" || stage === "registered")
      heading.current?.focus();
  }, [stage]);
  const field = chat.editing || session?.missing_fields[0];
  const label = session?.review_fields?.find((f) => f.key === field)?.label;
  const localInput =
    useMockApi ||
    !chat.online ||
    Boolean(
      import.meta.env.VITE_SUPABASE_URL &&
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    );
  return (
    <section className="cc-panel cc-card cc-chat">
      <h1 tabIndex={-1} ref={heading}>
        {t(stage === "registered" ? "receipt" : "assistant")}
      </h1>
      {stage !== "registered" && (
        <div
          className={stage === "collecting" ? "" : "cc-short"}
          role="log"
          ref={log}
          aria-label={t("assistant")}
          tabIndex={0}
        >
          <p>{t(localInput ? "hello" : "auth")}</p>
          {chat.turns.map(({ message, reply, contacts }) => (
            <div key={message.message_id} lang={message.language}>
              <p className="cc-mine">
                <span className="sr-only">{t("you")} </span>
                {message.text || (message.location ? t("gpsAttached") : "")}
              </p>
              {reply && (
                <p>
                  <span className="sr-only">{t("assistant")} </span>
                  {reply}
                  {speechMode !== "off" && (
                    <button
                      type="button"
                      aria-label={t("speak")}
                      disabled={!chat.online}
                      onClick={async () => {
                        try {
                          setSpeaking(true);
                          setSpeechError("");
                          await synthesizeSpeech(reply, language, () =>
                            setSpeaking(false),
                          );
                        } catch (error) {
                          setSpeechError(await speechErrorMessage(error));
                          setSpeaking(false);
                        }
                      }}
                    >
                      {t("speak")}
                    </button>
                  )}
                </p>
              )}
              {contacts && contacts.length > 0 && (
                <div
                  aria-label={
                    language === "mr"
                      ? "आपत्कालीन संपर्क"
                      : language === "hi"
                        ? "आपातकालीन संपर्क"
                        : "Emergency contacts"
                  }
                >
                  {contacts.map((contact) => (
                    <p key={contact.number}>
                      <a
                        href={contact.href}
                        className="cc-primary inline-block"
                      >
                        {contact.label}: {contact.number}
                      </a>{" "}
                      <a
                        href={contact.source}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {language === "mr"
                          ? "स्रोत"
                          : language === "hi"
                            ? "स्रोत"
                            : "Source"}
                      </a>
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {chat.warning && <p role="alert">{t(chat.warning)}</p>}
      {speechError && <p role="alert">{speechError}</p>}
      {speaking && (
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setSpeaking(false);
          }}
        >
          {t("stopSpeech")}
        </button>
      )}
      {chat.loading && <p role="status">{t("loading")}</p>}
      {chat.failed && <p role="alert">{t("failed")}</p>}

      {chat.warning === "refreshFailed" ? (
        <button disabled={chat.loading} onClick={chat.retryRefresh}>
          {t("retry")}
        </button>
      ) : (
        <>
          {stage === "contact" && <ContactCollection />}
          {(stage === "review" || stage === "submitting") && (
            <GrievanceReview />
          )}
          {stage === "registered" && <GrievanceReceipt />}
          {stage === "collecting" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void chat.send();
              }}
            >
              {field && (
                <label htmlFor="reply">
                  {chat.editing ? t("edit") : t("needed")} ·{" "}
                  {fieldLabel(field, label ?? field, t)}
                </label>
              )}
              <input
                id="reply"
                aria-label={field ? undefined : t("type")}
                placeholder={
                  field ? fieldLabel(field, label ?? field, t) : t("type")
                }
                autoComplete="off"
                disabled={!localInput || chat.loading}
                value={chat.text}
                onChange={(e) => chat.setText(e.target.value)}
              />
              {localInput && <MediaInput />}
              <div className="flex flex-wrap items-center">
                <button
                  className="cc-primary ml-auto"
                  disabled={
                    !localInput ||
                    !chat.online ||
                    chat.loading ||
                    (!chat.text.trim() &&
                      !chat.failed?.location &&
                      chat.attachments.length === 0 &&
                      !chat.location)
                  }
                >
                  {t(chat.failed?.text === chat.text ? "retry" : "send")}
                  <Icon name="send" />
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
