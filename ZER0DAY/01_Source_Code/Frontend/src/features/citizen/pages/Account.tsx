import { Link } from "react-router-dom";
import { useMockApi } from "../api/config";
import { LanguageSelector, useCitizen } from "../components/CitizenLayout";
import { InstallApp } from "../pwa/InstallApp";

export function Login() {
  const { t } = useCitizen();
  return (
    <section className="cc-panel cc-card">
      <h1>Track your complaint</h1>
      <p>Use the reference from your receipt in the original browser session to view a private complaint. Demo phone verification does not sign you in or unlock complaint history.</p>
      <Link className="cc-primary" to="/citizen/track">Track a complaint</Link>
      <Link className="cc-secondary" to="/citizen/chat">
        {t("enter")}
      </Link>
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
      <Link className="cc-secondary" to="/citizen/track">
        {t("track")}
      </Link>
    </section>
  );
}
