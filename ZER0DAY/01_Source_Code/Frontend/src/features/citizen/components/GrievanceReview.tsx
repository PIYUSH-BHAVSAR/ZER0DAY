import { useState } from "react";
import { useCitizen } from "./CitizenLayout";
import { languages, translator } from "../i18n/labels";
import type { Session } from "../api/contracts";

export function fieldLabel(
  key: string,
  fallback: string,
  t: ReturnType<typeof translator>,
) {
  switch (key) {
    case "description":
    case "category":
    case "duration":
    case "urgency":
    case "severity":
    case "affected_population":
    case "category_id_suggestion":
    case "locality":
    case "taluka":
    case "location_confirmation":
    case "location":
    case "road":
    case "damage":
      return t(key);
    default:
      return fallback;
  }
}

export function Summary({
  session,
  t,
}: {
  session: Session;
  t: ReturnType<typeof translator>;
}) {
  const contact = session.contact;
  const channel = contact?.preferred_channel ?? "manual";
  const masked = contact?.phone
    ? "•••• " + contact.phone.slice(-4)
    : contact?.email
      ? contact.email[0] + "•••@" + contact.email.split("@")[1]
      : null;
  return (
    <dl className="cc-summary-list">
      {session.review_fields?.map(({ key, label, display_value }) => {
        const value = display_value ?? session.draft[key];
        const display = Array.isArray(value)
          ? value.filter((x) => typeof x === "string").join(", ")
          : value;
        if (typeof display !== "string" && typeof display !== "number")
          return null;
        return (
          <div key={key}>
            <dt>{fieldLabel(key, label, t)}</dt>
            <dd>{display}</dd>
          </div>
        );
      })}
      <div>
        <dt>{t("channel")}</dt>
        <dd>
          {channel === "whatsapp"
            ? "WhatsApp"
            : channel === "sms"
              ? "SMS"
              : t(channel)}{" "}
          {masked}
        </dd>
      </div>
      {contact && (
        <div>
          <dt>{t("language")}</dt>
          <dd>{languages[contact.preferred_language]}</dd>
        </div>
      )}
      <div>
        <dt>{t("verification")}</dt>
        <dd>{t(masked ? "unverified" : "noContact")}</dd>
      </div>
    </dl>
  );
}

export function GrievanceReview() {
  const { t, chat } = useCitizen();
  const [editing, setEditing] = useState(false);
  if (!chat.session) return null;
  return (
    <div className="cc-step">
      <h2>{t("review")}</h2>
      <Summary t={t} session={chat.session} />
      {!chat.locked && (
        <>
          <button
            className="cc-secondary"
            aria-expanded={editing}
            onClick={() => setEditing(!editing)}
          >
            {t("edit")}
          </button>
          {editing && (
            <div className="flex flex-wrap gap-2">
              {chat.session.review_fields
                ?.filter((f) => f.editable)
                .map((f) => (
                  <button
                    key={f.key}
                    className="cc-secondary"
                    onClick={() => chat.edit(f.key)}
                  >
                    {fieldLabel(f.key, f.label, t)}
                  </button>
                ))}
              <button
                className="cc-secondary"
                hidden={!chat.session.contact}
                onClick={() => chat.edit("contact")}
              >
                {t("changeContact")}
              </button>
              <button
                className="cc-secondary"
                onClick={() => chat.edit("media")}
              >
                {t("addEvidence")}
              </button>
            </div>
          )}
        </>
      )}
      {!editing && (
        <button
          disabled={
            (!chat.online && !chat.session.contact) ||
            chat.stage === "submitting" ||
            chat.warning === "refreshFailed" ||
            !!chat.queued
          }
          className="cc-primary"
          onClick={chat.submit}
        >
          {t(
            chat.stage === "submitting"
              ? "submitting"
              : !chat.online
                ? "queueSubmission"
                : chat.locked
                  ? "retry"
                  : "confirm",
          )}
        </button>
      )}
    </div>
  );
}
