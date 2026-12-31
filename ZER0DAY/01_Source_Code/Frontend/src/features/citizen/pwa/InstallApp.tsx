import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import manifest from "./citizen.webmanifest?url&no-inline";
import logo from "./civic.png";
import type { translator } from "../i18n/labels";

interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function useInstall() {
  const [event, setEvent] = useState<InstallEvent>();
  const [ios, setIos] = useState(false);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const installed = () => {
      setEvent(undefined);
      setIos(false);
    };
    const active = () =>
      standalone.matches || ("standalone" in navigator && navigator.standalone);
    const capture = (e: Event) => {
      if (active()) return;
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    if (!active())
      setIos(
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
          (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
      );
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    standalone.addEventListener("change", installed);
    const links = [
      ["manifest", manifest],
      ["apple-touch-icon", logo],
    ].map(([rel, href]) => {
      const link = document.createElement("link");
      link.rel = rel;
      link.href = href;
      document.head.append(link);
      return link;
    });
    return () => {
      links.forEach((link) => link.remove());
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installed);
      standalone.removeEventListener("change", installed);
    };
  }, []);
  return {
    ios,
    prompt: event
      ? async () => {
          setEvent(undefined);
          await event.prompt().catch(() => undefined);
        }
      : undefined,
  };
}

export function InstallApp({
  install,
  t,
}: {
  install: ReturnType<typeof useInstall>;
  t: ReturnType<typeof translator>;
}) {
  if (install.prompt)
    return (
      <button className="cc-secondary" onClick={install.prompt}>
        <Icon name="download" />
        {t("install")}
      </button>
    );
  if (install.ios)
    return (
      <details>
        <summary>{t("install")}</summary>
        <p>{t("ios")}</p>
      </details>
    );
  return null;
}
