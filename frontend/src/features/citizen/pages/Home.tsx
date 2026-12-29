import { useState } from "react";
import { Link } from "react-router-dom";
import { useCitizen } from "../components/CitizenLayout";
import { Icon } from "../components/Icon";
import { InstallApp } from "../pwa/InstallApp";

export function Home() {
  const { t, install, chat } = useCitizen();
  const [notice, setNotice] = useState(false);
  const services = [
    ["report", "newCase", "chat"],
    ["track", "lookup", "track"],
    ["draft", "resume", "chat"],
    ["help", "help", "profile#help"],
  ] as const;
  return (
    <>
      <section className="cc-hero">
        <h1>{t("welcome")}</h1>
        <p>
          {t("intro")} <strong>{t("registration")}</strong>
        </p>
        <Link
          className="cc-primary"
          to="/citizen/chat"
          onClick={() => {
            if (chat.receipt) chat.reset();
          }}
        >
          <Icon name="plus" />
          {t("cta")}
        </Link>
      </section>
      <div className="cc-row">
        <h2>{t("quick")}</h2>
        <InstallApp install={install} t={t} />
      </div>
      <div className="cc-services">
        {services.map(([icon, label, path]) => (
          <Link
            className="cc-card"
            key={icon}
            to={"/citizen/" + path}
            onClick={(e) => {
              if (icon === "draft" && !chat.active) {
                e.preventDefault();
                setNotice(true);
              }
              if (icon === "report" && !chat.locked && !chat.reset())
                e.preventDefault();
            }}
          >
            <span className={"cc-icon " + icon}>
              <Icon name={icon} />
            </span>
            {t(icon === "draft" && chat.receipt ? "receipt" : label)}
            <Icon name="arrow" />
          </Link>
        ))}
      </div>
      {notice && <p role="status">{t("noDraft")}</p>}
      <div className="cc-row">
        <h2>{t("secure")}</h2>
      </div>
      <section className="cc-card cc-recent">
        <Link to="/citizen/track">
          <span className="cc-icon">
            <Icon name="shield" />
          </span>
          <div className="cc-summary flex-1">
            <b>{t("lookup")}</b>
            <small>{t("hint")}</small>
          </div>
          <Icon name="right" />
        </Link>
      </section>
    </>
  );
}
