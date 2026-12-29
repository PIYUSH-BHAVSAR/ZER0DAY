import { useEffect, useRef } from "react";
import { useCitizen } from "../components/CitizenLayout";
import { Icon } from "../components/Icon";
import { useMockApi } from "../api/config";

export function Chat() {
  const { t, chat } = useCitizen();
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [chat.turns]);
  return (
    <section className="cc-panel cc-card cc-chat">
      <h1>{t("assistant")}</h1>
      <div role="log" ref={log} aria-label={t("assistant")} tabIndex={0}>
        <p>{t(useMockApi ? "hello" : "auth")}</p>
        {chat.turns.map(({ message, reply }) => (
          <div key={message.message_id} lang={message.language}>
            <p className="cc-mine">
              <span className="sr-only">{t("you")} </span>
              {message.text}
            </p>
            {reply && (
              <p>
                <span className="sr-only">{t("assistant")} </span>
                {reply}
              </p>
            )}
          </div>
        ))}
      </div>
      {chat.loading && <p role="status">{t("loading")}</p>}
      {chat.failed && <p role="alert">{t("failed")}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void chat.send();
        }}
      >
        <input
          aria-label={t("type")}
          placeholder={t("type")}
          autoComplete="off"
          disabled={!useMockApi || chat.loading}
          value={chat.text}
          onChange={(e) => chat.setText(e.target.value)}
        />
        <div className="flex flex-wrap items-center">
          {(["mic", "camera", "clip"] as const).map((icon) => (
            <button
              type="button"
              disabled
              key={icon}
              aria-label={t(icon) + " · " + t("pending")}
            >
              <Icon name={icon} />
            </button>
          ))}
          <button
            className="cc-primary ml-auto"
            disabled={!useMockApi || chat.loading || !chat.text.trim()}
          >
            {t(chat.failed?.text === chat.text ? "retry" : "send")}
            <Icon name="send" />
          </button>
        </div>
      </form>
    </section>
  );
}
