import { useState } from "react";
import { Link } from "react-router-dom";
import { useMockApi } from "../api/config";
import { LanguageSelector, useCitizen } from "../components/CitizenLayout";
import { InstallApp } from "../pwa/InstallApp";

export function validMobile(number: string) {
  return /^[6-9][0-9]{9}$/.test(
    number.trim().replace(/[०-९]/g, (n) => String(n.charCodeAt(0) - 2406)),
  );
}
export function Login() {
  const { t } = useCitizen();
  const [result, setResult] = useState<"invalid" | "otp">();
  return (
    <section className="cc-panel cc-card">
      <h1>{t("login")}</h1>
      <p>{t("registration")}</p>
      <Link className="cc-secondary" to="/citizen/chat">
        {t("enter")}
      </Link>
      {useMockApi ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setResult(
              validMobile(e.currentTarget.mobile.value) ? "otp" : "invalid",
            );
          }}
        >
          <label htmlFor="mobile">{t("mobile")}</label>
          <input
            id="mobile"
            type="tel"
            autoComplete="off"
            placeholder={t("digits")}
            aria-invalid={result === "invalid"}
            aria-describedby="otp"
            onChange={() => setResult(undefined)}
          />
          <button className="cc-primary">{t("next")}</button>
          <div id="otp" role="status">
            {result && (
              <p role={result === "invalid" ? "alert" : undefined}>
                {t(result)}
              </p>
            )}
          </div>
        </form>
      ) : (
        <p>{t("pending")}</p>
      )}
      <p>{t("notice")}</p>
    </section>
  );
}

export function Profile() {
  const settings = useCitizen();
  const { t, install } = settings;
  return (
    <section className="cc-panel cc-card">
      <h1>{t("guestProfile")}</h1>
      <div className="cc-row">
        <b>{t("language")}</b>
        <LanguageSelector {...settings} />
      </div>
      <label htmlFor="channel">{t("channel")}</label>
      <select id="channel">
        <option value="manual">{t("manual")}</option>
        <option value="sms">SMS</option>
        <option value="whatsapp">WhatsApp</option>
        <option value="email">{t("email")}</option>
        <option value="voice">{t("voice")}</option>
      </select>
      <p>{t("preview")}</p>
      <InstallApp t={t} install={install} />
      <h2 id="help" tabIndex={-1}>
        {t("help")}
      </h2>
      <p>{t(useMockApi ? "guide" : "auth")}</p>
      <h2>{t("privacy")}</h2>
      <p>{t("notice")}</p>
      <Link className="cc-secondary" to="/citizen/login">
        {t("login")}
      </Link>
    </section>
  );
}
