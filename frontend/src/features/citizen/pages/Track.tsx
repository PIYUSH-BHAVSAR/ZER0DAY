import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getGrievance } from "../api/citizenApi";
import { useMockApi } from "../api/config";
import { demoAccess } from "../api/demoCases";
import type { Grievance } from "../api/contracts";
import { Icon } from "../components/Icon";
import { useCitizen } from "../components/CitizenLayout";
import { translator, type Language } from "../i18n/labels";

type Translate = ReturnType<typeof translator>;
const english = translator("en");
function demoLabel(value: string | null | undefined, t: Translate) {
  if (!value) return t("notAvailable");
  const keys = [
    "desk",
    "submitted",
    "registered",
    "assigned",
    "progress",
    "escalated",
    "resolved",
    "water",
    "light",
    "waterDept",
    "lightDept",
    "waterCategory",
    "lightCategory",
    "highPriority",
    "normalPriority",
    "inspectionScheduled",
    "landmarkRequest",
    "citizenPhoto",
  ] as const;
  if (
    value === "submitted" ||
    value === "registered" ||
    value === "assigned" ||
    value === "progress" ||
    value === "escalated" ||
    value === "resolved"
  )
    return t(value);
  for (const key of keys) if (english(key) === value) return t(key);
  if (value === "high") return t("highPriority");
  if (value === "normal") return t("normalPriority");
  return value;
}
function formatted(value: string, language: Language) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(language + "-IN");
}
export function deadlineIndicator(
  deadline: string,
  status: string,
  t: Translate,
  now = Date.now(),
) {
  if (status === "resolved") return t("resolved");
  const difference = new Date(deadline).getTime() - now;
  if (!Number.isFinite(difference)) return t("notAvailable");
  const magnitude = Math.abs(difference);
  const hours = Math.max(1, Math.ceil(magnitude / 3_600_000));
  const days = Math.ceil(hours / 24);
  const amount =
    hours >= 24
      ? days + " " + t(days === 1 ? "day" : "days")
      : hours + " " + t(hours === 1 ? "hour" : "hours");
  return (difference <= 0 ? t("overdue") : t("remaining")) + " · " + amount;
}
export function GrievanceCard({ item, t }: { item: Grievance; t: Translate }) {
  const icon =
    item.category === "Water Supply"
      ? "water"
      : item.category === "Lighting"
        ? "light"
        : "draft";
  return (
    <>
      <span className={"cc-icon " + icon}>
        <Icon name={icon} />
      </span>
      <div className="cc-summary">
        <b>{demoLabel(item.description, t)}</b>
        <small>{item.grievance_id}</small>
      </div>
      <span className={"cc-status " + item.status}>
        {demoLabel(item.status, t)}
      </span>
    </>
  );
}
export function GrievanceDetails({
  item,
  language,
  t,
}: {
  item: Grievance;
  language: Language;
  t: Translate;
}) {
  const events = [...item.timeline].sort(
    (a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at),
  );
  return (
    <div role="status">
      <div className="cc-detail">
        <GrievanceCard item={item} t={t} />
      </div>
      <dl className="cc-summary-list">
        <div>
          <dt>{t("category")}</dt>
          <dd>{demoLabel(item.category, t)}</dd>
        </div>
        <div>
          <dt>{t("department")}</dt>
          <dd>{demoLabel(item.department, t)}</dd>
        </div>
        <div>
          <dt>{t("priority")}</dt>
          <dd>{demoLabel(item.priority, t)}</dd>
        </div>
        <div>
          <dt>{t("registeredAt")}</dt>
          <dd>
            {item.registered_at ? (
              <time dateTime={item.registered_at}>
                {formatted(item.registered_at, language)}
              </time>
            ) : (
              t("notAvailable")
            )}
          </dd>
        </div>
        <div>
          <dt>{t("deadline")}</dt>
          <dd>
            {item.sla_deadline_at ? (
              <>
                <time dateTime={item.sla_deadline_at}>
                  {formatted(item.sla_deadline_at, language)}
                </time>
                <br />
                <strong>
                  {deadlineIndicator(item.sla_deadline_at, item.status, t)}
                </strong>
              </>
            ) : (
              t("notAvailable")
            )}
          </dd>
        </div>
        <div>
          <dt>{t("escalationLevel")}</dt>
          <dd>{item.escalation_level ?? t("notAvailable")}</dd>
        </div>
      </dl>
      <h2>{t("timeline")}</h2>
      {events.length ? (
        <ol>
          {events.map((event) => (
            <li key={event.event_id}>
              <time dateTime={event.occurred_at}>
                {formatted(event.occurred_at, language)}
              </time>{" "}
              · {demoLabel(event.status, t)}
              {event.note && <span> · {demoLabel(event.note, t)}</span>}
            </li>
          ))}
        </ol>
      ) : (
        <p>{t("noTimeline")}</p>
      )}
      {!!item.department_updates?.length && (
        <section>
          <h2>{t("departmentUpdates")}</h2>
          <ul>
            {item.department_updates.map((update) => (
              <li key={update.update_id}>
                <time dateTime={update.occurred_at}>
                  {formatted(update.occurred_at, language)}
                </time>{" "}
                · {demoLabel(update.text, t)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!item.information_requests?.length && (
        <section>
          <h2>{t("informationRequests")}</h2>
          <ul>
            {item.information_requests.map((request) => (
              <li key={request.request_id}>
                <time dateTime={request.occurred_at}>
                  {formatted(request.occurred_at, language)}
                </time>{" "}
                · {demoLabel(request.question, t)} ·{" "}
                {t(request.answered ? "answered" : "responseNeeded")}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!item.evidence?.length && (
        <section>
          <h2>{t("evidenceMetadata")}</h2>
          <ul>
            {item.evidence.map((evidence) => (
              <li key={evidence.evidence_id}>
                {demoLabel(evidence.label, t)} · {evidence.mime_type} ·{" "}
                <time dateTime={evidence.received_at}>
                  {formatted(evidence.received_at, language)}
                </time>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!item.municipal_citations?.length && (
        <section>
          <h2>{t("municipalCitations")}</h2>
          <ul>
            {item.municipal_citations.map((citation, index) => (
              <li key={index}>
                {citation.title} · {t("page")} {citation.page}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function Track() {
  const { t, language, chat } = useCitizen();
  const fromReceipt = useLocation().state?.fromReceipt
    ? chat.receipt
    : undefined;
  const [reference, setReference] = useState("");
  const [code, setCode] = useState("");
  const [item, setItem] = useState<Grievance>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<
    "missing" | "trackingRefreshFailed" | null
  >(null);
  const access = useRef<{ reference: string; code: string } | null>(null);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
      access.current = null;
    },
    [],
  );
  async function load(
    referenceToUse: string,
    codeToUse: string,
    refreshing = false,
  ) {
    if (!useMockApi || !referenceToUse || !codeToUse) return;
    const current = ++generation.current;
    setCode("");
    setItem(undefined);
    setLoading(true);
    setError(null);
    try {
      const record = await getGrievance(referenceToUse, {
        method: "recovery_code",
        recovery_code: codeToUse,
      });
      if (!record.simulated) throw new Error("Tracking response unavailable");
      if (generation.current === current) {
        access.current = { reference: referenceToUse, code: codeToUse };
        setItem(record);
      }
    } catch {
      if (generation.current === current) {
        access.current = null;
        setError(refreshing ? "trackingRefreshFailed" : "missing");
      }
    } finally {
      if (generation.current === current) setLoading(false);
    }
  }
  useEffect(() => {
    if (!useMockApi || !chat.online || !fromReceipt?.demo_recovery_code) return;
    setReference(fromReceipt.grievance_id);
    void load(fromReceipt.grievance_id, fromReceipt.demo_recovery_code);
    return () => {
      generation.current++;
      access.current = null;
    };
  }, [fromReceipt, chat.online]);
  useEffect(() => {
    if (!chat.online) clearPrivate();
  }, [chat.online]);
  function clearPrivate() {
    generation.current++;
    access.current = null;
    setItem(undefined);
    setError(null);
    setLoading(false);
  }
  return (
    <section className="cc-panel cc-card">
      <h1>{t("secure")}</h1>
      <p>{t("hint")}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void load(reference.trim().toUpperCase(), code.trim());
        }}
      >
        <label htmlFor="reference">{t("ref")}</label>
        <input
          disabled={!useMockApi || !chat.online}
          required
          id="reference"
          autoComplete="off"
          value={reference}
          placeholder={useMockApi ? "DEMO-1042" : t("ref")}
          onChange={(event) => {
            setReference(event.target.value);
            clearPrivate();
          }}
        />
        <label htmlFor="recovery">{t("recovery")}</label>
        <input
          id="recovery"
          type="password"
          autoComplete="off"
          required
          disabled={!useMockApi || !chat.online}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            clearPrivate();
          }}
        />
        <button
          className="cc-primary"
          disabled={
            !useMockApi ||
            !chat.online ||
            !reference.trim() ||
            !code.trim() ||
            loading
          }
        >
          {t("track")}
        </button>
      </form>
      {!useMockApi ? (
        <p>{t("auth")}</p>
      ) : (
        <>
          {!chat.online && <p role="status">{t("offlineTracking")}</p>}
          {loading && <p role="status">{t("loading")}</p>}
          {error && <p role="alert">{t(error)}</p>}
          {item && (
            <>
              <button
                type="button"
                className="cc-secondary"
                disabled={loading || !chat.online}
                onClick={() => {
                  if (access.current)
                    void load(
                      access.current.reference,
                      access.current.code,
                      true,
                    );
                }}
              >
                {t("refresh")}
              </button>
              <GrievanceDetails item={item} language={language} t={t} />
            </>
          )}
          {!item && !loading && (
            <details>
              <summary>{t("examples")}</summary>
              {demoAccess.map(({ reference, code }) => (
                <p key={reference}>
                  {reference} · {code}
                </p>
              ))}
            </details>
          )}
        </>
      )}
      <Link to="/citizen/login">
        {t("login")} · {t("pending")}
      </Link>
    </section>
  );
}
