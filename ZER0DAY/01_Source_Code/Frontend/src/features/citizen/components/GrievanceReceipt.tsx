import { DemoPhoneOtp } from "./DemoPhoneOtp";
import { WhatsAppUpdates } from "./WhatsAppUpdates";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useCitizen } from "./CitizenLayout";
import { Summary } from "./GrievanceReview";

export function GrievanceReceipt() {
  const { t, language, chat } = useCitizen();
  const { receipt, session } = chat;
  const [copy, setCopy] = useState<"copied" | "copyFailed">();
  if (!receipt || !session) return null;
  const { grievance_id, submitted_at, demo_recovery_code } = receipt;
  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(
        grievance_id + "\n" + demo_recovery_code,
      );
      setCopy("copied");
    } catch {
      setCopy("copyFailed");
    }
  }
  return (
    <section className="cc-step">
      <h2 role="status">{t("success")}</h2>
      {receipt.simulated && <p>{t("simulation")}</p>}
      <div className="cc-access">
        <b>{t("ref")}</b>
        <code>{receipt.reference ?? grievance_id}</code>
        {demo_recovery_code && <b>{t("recovery")}</b>}
        <code>{demo_recovery_code}</code>
        <span>
          {receipt.status === "submitted" ? t("submitted") : receipt.status}
          {submitted_at && (
            <time dateTime={submitted_at}>
              {" "}
              · {new Date(submitted_at).toLocaleString(language + "-IN")}
            </time>
          )}
        </span>
      </div>
      {demo_recovery_code && <p>{t("saveCode")}</p>}
      {demo_recovery_code && (
        <button className="cc-secondary" onClick={copyDetails}>
          {t("copy")}
        </button>
      )}
      {copy && <p role="status">{t(copy)}</p>}
      <Link
        className="cc-primary"
        to="/citizen/track"
        state={{ fromReceipt: true }}
      >
        {t("lookup")}
      </Link>
      {receipt.reference &&
        !receipt.simulated &&
        (import.meta.env.MODE === "development" ? (
          <DemoPhoneOtp key={receipt.reference} />
        ) : (
          <WhatsAppUpdates
            key={receipt.reference}
            reference={receipt.reference}
          />
        ))}
      <Summary t={t} session={session} />
      <Link className="cc-secondary" to="/citizen/">
        {t("home")}
      </Link>
      <button onClick={() => chat.reset()}>{t("another")}</button>
    </section>
  );
}
