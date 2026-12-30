import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useOutletContext,
} from "react-router-dom";
import { useMockApi } from "../api/config";
import { languages, translator, type Language } from "../i18n/labels";
import { useInstall } from "../pwa/InstallApp";
import { Icon } from "./Icon";
import { useChat } from "../hooks/useChat";
import logo from "../pwa/civic.png";
import { useConnectivity } from "../offline/connectivity";
import { OfflinePanel } from "../offline/OfflinePanel";
import "../citizen.css";

const key = "citizen.language";
function preference(): Language {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "mr" || saved === "hi") return saved;
  } catch {
    /* Storage may be disabled. */
  }
  return "en";
}
type Settings = {
  language: Language;
  change: (language: Language) => void;
  t: ReturnType<typeof translator>;
};
export function useCitizen() {
  return useOutletContext<
    Settings & {
      chat: ReturnType<typeof useChat>;
      install: ReturnType<typeof useInstall>;
    }
  >();
}
export function LanguageSelector({ language, change, t }: Settings) {
  return (
    <label className="cc-language">
      <Icon name="globe" />
      <select
        aria-label={t("language")}
        value={language}
        onChange={(e) => change(e.target.value as Language)}
      >
        {Object.entries(languages).map(([code, label]) => (
          <option lang={code} key={code} value={code}>
            {label}
          </option>
        ))}
      </select>
      <Icon name="down" />
    </label>
  );
}

export function CitizenLayout() {
  const [language, setLanguage] = useState(preference);
  const t = translator(language);
  const install = useInstall();
  const { online, reconnected } = useConnectivity();
  const chat = useChat(language, online);
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .register("/citizen/sw.js", { scope: "/citizen/" })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    const before = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = before;
    };
  }, [language]);
  useEffect(() => {
    if (hash === "#help") document.getElementById("help")?.focus();
    else {
      window.scrollTo(0, 0);
      document.getElementById("cc-main")?.focus({ preventScroll: true });
    }
  }, [pathname, hash]);
  function change(value: Language) {
    setLanguage(value);
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Keep the runtime preference. */
    }
  }
  const context = { language, change, t, install, chat };
  return (
    <div className="cc" lang={language}>
      <title>Nanded Citizen Connect</title>
      <header>
        <div className="cc-shell cc-head">
          <Link className="cc-brand" to="/citizen/">
            <img width="44" height="44" src={logo} alt="" />
            <span>
              Nanded <span>Citizen Connect</span>
            </span>
          </Link>
          <nav aria-label={t("home")}>
            {(
              [
                ["home", ""],
                ["report", "chat"],
                ["track", "track"],
                ["profile", "profile"],
              ] as const
            ).map(([name, path]) => (
              <NavLink
                key={name}
                to={
                  name === "home" && pathname === "/citizen"
                    ? pathname
                    : "/citizen/" + path
                }
                end
              >
                <Icon name={name} />
                {t(name)}
              </NavLink>
            ))}
          </nav>
          <LanguageSelector {...context} />
        </div>
      </header>
      <main id="cc-main" tabIndex={-1} className="cc-shell">
        <div className="cc-meta">
          <span>
            <Icon name="shield" />
            {t("prototype")}
          </span>
          {useMockApi && <strong>{t("demo")}</strong>}
          <strong role="status">
            {t(online ? "onlineStatus" : "offlineStatus")}
          </strong>
          {reconnected && <strong role="status">{t("reconnected")}</strong>}
        </div>
        <OfflinePanel chat={chat} t={t} change={change} />
        <Outlet context={context} />
      </main>
      <footer className="cc-shell">
        <Link to="/citizen/login">{t("login")}</Link> · {t("pending")}
      </footer>
    </div>
  );
}
