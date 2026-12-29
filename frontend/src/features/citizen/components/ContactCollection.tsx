import { useState } from "react";
import {
  manual,
  changeChoice,
  preferences,
  type ContactChoice,
} from "../contact";
import { useCitizen } from "./CitizenLayout";

export function ContactCollection() {
  const { t, chat, language } = useCitizen();
  const { choice, setChoice } = chat;
  const [invalid, setInvalid] = useState(false);
  const email = choice.channel === "email";
  function change(update: Partial<ContactChoice>) {
    setInvalid(false);
    setChoice(changeChoice(choice, update));
  }
  return (
    <form
      className="cc-step"
      autoComplete="off"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const contact = preferences(choice, language);
        if (!contact) {
          setInvalid(true);
          return;
        }
        void chat.send(contact);
      }}
    >
      <h2>{t("contactQuestion")}</h2>
      <p>{t("manualHint")}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="cc-secondary"
          disabled={chat.loading}
          aria-pressed={!email && choice.channel !== "manual"}
          onClick={() =>
            change({ channel: "sms", destination: "", consent: false })
          }
        >
          {t("shareMobile")}
        </button>
        <button
          type="button"
          className="cc-secondary"
          disabled={chat.loading}
          aria-pressed={email}
          onClick={() =>
            change({ channel: "email", destination: "", consent: false })
          }
        >
          {t("shareEmail")}
        </button>
      </div>
      {choice.channel !== "manual" && (
        <>
          <label htmlFor="destination">{t(email ? "email" : "mobile")}</label>
          <input
            disabled={chat.loading}
            id="destination"
            type={email ? "email" : "tel"}
            placeholder={email ? "name@example.com" : "+91 9XXXXXXXXX"}
            value={choice.destination}
            aria-invalid={invalid}
            onChange={(e) => change({ destination: e.target.value })}
          />
          {invalid && <p role="alert">{t(email ? "badEmail" : "invalid")}</p>}
          {!email && (
            <>
              <label htmlFor="notify">{t("channel")}</label>
              <select
                id="notify"
                disabled={chat.loading}
                value={choice.channel}
                onChange={(e) =>
                  change({
                    channel: e.target.value as ContactChoice["channel"],
                  })
                }
              >
                <option value="sms">SMS</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="voice">{t("voice")}</option>
              </select>
            </>
          )}
          <label className="cc-consent">
            <input
              type="checkbox"
              checked={choice.consent}
              disabled={chat.loading}
              onChange={(e) => change({ consent: e.target.checked })}
            />
            {t("consent")}
          </label>
          <p>{t("unverifiedHint")}</p>
          <button className="cc-primary" disabled={chat.loading}>
            {t("review")}
          </button>
        </>
      )}
      <button
        className="cc-secondary"
        type="button"
        disabled={chat.loading}
        onClick={() => chat.send(preferences(manual, language)!)}
      >
        {t("skip")}
      </button>
    </form>
  );
}
