import { useState } from "react";
import { Link } from "react-router-dom";
import { getGrievance } from "../api/citizenApi";
import { useMockApi } from "../api/config";
import { demoAccess } from "../api/demoCases";
import { Icon } from "../components/Icon";
import { useCitizen } from "../components/CitizenLayout";

import { translator } from "../i18n/labels";
import type { Grievance } from "../api/contracts";

const english = translator("en");
function demoLabel(value: string | null, t: ReturnType<typeof translator>) {
  if (value === "submitted" || value === "progress" || value === "assigned")
    return t(value);
  for (const key of ["water", "light", "waterDept", "lightDept"] as const) {
    if (english(key) === value) return t(key);
  }
  return value;
}
export function GrievanceCard({ item }: { item: Grievance }) {
  const { t } = useCitizen();
  const icon = item.category === "Water Supply" ? "water" : "light";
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

export function Track() {
  const { t } = useCitizen();
  const [reference, setReference] = useState("");
  const [code, setCode] = useState("");
  const [item, setItem] = useState<Grievance>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function lookup() {
    if (!useMockApi || loading) return;
    setCode("");
    setItem(undefined);
    setLoading(true);
    setError(false);
    try {
      const record = await getGrievance(reference.trim().toUpperCase(), {
        method: "recovery_code",
        recovery_code: code.trim(),
      });
      if (!record.simulated) throw new Error();
      setItem(record);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <section className="cc-panel cc-card">
      <h1>{t("secure")}</h1>
      <p>{t("hint")}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookup();
        }}
      >
        <label htmlFor="reference">{t("ref")}</label>

        <input
          disabled={!useMockApi || loading}
          required
          id="reference"
          autoComplete="off"
          value={reference}
          placeholder={useMockApi ? "DEMO-1042" : t("ref")}
          onChange={(e) => {
            setReference(e.target.value);
            setError(false);
            setItem(undefined);
          }}
        />
        <label htmlFor="recovery">{t("recovery")}</label>
        <input
          id="recovery"
          type="password"
          autoComplete="off"
          required
          disabled={!useMockApi || loading}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(false);
            setItem(undefined);
          }}
        />
        <button
          className="cc-primary"
          disabled={!useMockApi || !reference.trim() || !code.trim() || loading}
        >
          {t("track")}
        </button>
      </form>
      {!useMockApi ? (
        <p>{t("auth")}</p>
      ) : (
        <>
          {loading ? (
            <p role="status">{t("loading")}</p>
          ) : item ? (
            <div role="status">
              <div className="cc-detail">
                <GrievanceCard item={item} />
              </div>
              <p>
                {t("department")} · {demoLabel(item.department, t)}
              </p>
              <h2>{t("timeline")}</h2>
              <ol>
                {item.timeline
                  .filter((step): step is string => typeof step === "string")
                  .map((step) => (
                    <li key={step}>{demoLabel(step, t)}</li>
                  ))}
              </ol>
            </div>
          ) : (
            <>
              {error && <p role="alert">{t("missing")}</p>}
              <details>
                <summary>{t("examples")}</summary>
                {demoAccess.map(({ reference, code }) => (
                  <p key={reference}>
                    {reference} · {code}
                  </p>
                ))}
              </details>
            </>
          )}
        </>
      )}
      <Link to="/citizen/login">
        {t("login")} · {t("pending")}
      </Link>
    </section>
  );
}
