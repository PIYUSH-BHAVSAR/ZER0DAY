import { useNavigate } from "react-router-dom";
import type { useChat } from "../hooks/useChat";
import type { Language, translator } from "../i18n/labels";

export function OfflinePanel({
  chat,
  t,
  change,
}: {
  chat: ReturnType<typeof useChat>;
  t: ReturnType<typeof translator>;
  change: (language: Language) => void;
}) {
  const navigate = useNavigate();
  if (!chat.active && !chat.localDraft && !chat.queued) return null;
  const status = chat.queued
    ? chat.localStatus === "reconnecting"
      ? "syncReconnecting"
      : chat.localStatus === "failed"
        ? "syncFailed"
        : chat.localStatus === "review_needed"
          ? "syncReviewNeeded"
          : "syncPending"
    : chat.localStatus === "saving"
      ? "draftSaving"
      : chat.localStatus === "failed"
        ? "draftSaveFailed"
        : chat.localDraft
          ? "draftSaved"
          : undefined;
  return (
    <section className="cc-card cc-local" aria-label={t("localDraftHeading")}>
      <h2>{t("localDraftHeading")}</h2>
      {!chat.localConsent && <p>{t("localPrivacyNotice")}</p>}
      {status && <p role="status">{t(status)}</p>}
      {chat.localDraft && (
        <button
          type="button"
          className="cc-secondary"
          onClick={() => {
            const language = chat.resumeLocal();
            if (language) {
              change(language);
              navigate("/citizen/chat");
            }
          }}
        >
          {t("resumeLocal")}
        </button>
      )}
      {chat.resumedLocal &&
        chat.localDraft &&
        Object.keys(chat.localDraft.fields).length > 0 && (
          <details>
            <summary>{t("savedFields")}</summary>
            <dl className="cc-summary-list">
              {Object.entries(chat.localDraft.fields).map(([key, value]) => (
                <div key={key}>
                  <dt>
                    {key === "affected_population"
                      ? t("affectedPopulation")
                      : key === "urgency" ||
                          key === "severity" ||
                          key === "description" ||
                          key === "category" ||
                          key === "location" ||
                          key === "duration"
                        ? t(key)
                        : key}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      {!chat.localConsent && chat.active && (
        <button
          type="button"
          className="cc-secondary"
          onClick={() => {
            void chat.saveLocalDraft();
          }}
        >
          {t("saveLocal")}
        </button>
      )}
      {chat.queued &&
        chat.queued.attempts === 0 &&
        chat.localStatus !== "reconnecting" && (
          <button
            type="button"
            className="cc-secondary"
            onClick={() => {
              void chat.cancelQueue();
            }}
          >
            {t("cancelQueued")}
          </button>
        )}
      {chat.queued &&
        chat.online &&
        chat.localStatus === "failed" &&
        chat.queued.attempts < 3 && (
          <button
            type="button"
            className="cc-secondary"
            onClick={chat.retrySync}
          >
            {t("retrySync")}
          </button>
        )}
      {chat.localDraft && (
        <button
          type="button"
          onClick={() => {
            if (
              window.confirm(
                t(
                  chat.queued?.attempts
                    ? "deleteDraftOnlyConfirm"
                    : "deleteLocalConfirm",
                ),
              )
            )
              void chat.deleteLocal();
          }}
        >
          {t("deleteLocal")}
        </button>
      )}
    </section>
  );
}
