import { WhatsAppUpdates } from "../components/WhatsAppUpdates";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  citizenAccountId,
  ensureCitizenSession,
  json,
} from "../../../shared/api/client";
import { useCitizen } from "../components/CitizenLayout";

type Case = {
  updates?: { message: string; created_at: string }[];
  information_answer?: {
    quote: string;
    source: string;
    title: string;
    page: number;
    version: string;
  }[];
  reference: string;
  status: string;
  revision: number;
  submitted_at: string;
};
export function CaseStatus() {
  const { chat } = useCitizen();
  const [reference, setReference] = useState(chat.receipt?.reference ?? "");
  const [item, setItem] = useState<Case>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const account = citizenAccountId();
  const [cases, setCases] = useState<Case[]>();
  const [page, setPage] = useState(0);
  const [listError, setListError] = useState(false);
  useEffect(() => {
    if (!account) return;
    let active = true;
    ensureCitizenSession()
      .then(() => json<Case[]>(`/citizen/cases?offset=${page * 20}&limit=21`))
      .then((rows) => {
        if (active) {
          setCases(rows);
          setListError(false);
        }
      })
      .catch(() => {
        if (active) setListError(true);
      });
    return () => {
      active = false;
    };
  }, [account, page, item?.status]);

  async function load(resolved?: boolean, selected = reference) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await ensureCitizenSession();
      const path = "/citizen/cases/" + encodeURIComponent(selected.trim());
      setItem(
        await json<Case>(
          resolved === undefined ? path : path + "/feedback",
          resolved === undefined
            ? {}
            : {
                method: "POST",
                body: JSON.stringify({ resolved, revision: item?.revision }),
              },
        ),
      );
    } catch {
      setItem(undefined);
      setError(
        "Check the reference and use the original session. Refresh before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="cc-panel cc-card">
      <h1>{account ? "My complaints" : "Track your grievance"}</h1>
      {account ? (
        <>
          <Link to="/citizen/login" className="cc-secondary">
            Citizen account
          </Link>
          {listError && (
            <p role="alert">
              Could not load your complaints. Reopen your citizen account and
              sign in again if needed.
            </p>
          )}
          {!listError && cases?.length === 0 && (
            <p>No complaints on this account yet.</p>
          )}
          {cases && cases.length > 0 && (
            <ul className="grid gap-2" aria-label="Your complaints">
              {cases.slice(0, 20).map((entry) => (
                <li key={entry.reference}>
                  <button
                    type="button"
                    className="cc-secondary"
                    disabled={busy}
                    onClick={() => {
                      setReference(entry.reference);
                      void load(undefined, entry.reference);
                    }}
                  >
                    {entry.reference} · {entry.status}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {page > 0 && (
            <button type="button" onClick={() => setPage(page - 1)}>
              Previous
            </button>
          )}
          {(cases?.length ?? 0) > 20 && (
            <button type="button" onClick={() => setPage(page + 1)}>
              Next
            </button>
          )}
        </>
      ) : null}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <label>
          Reference
          <input
            required
            disabled={busy}
            value={reference}
            onChange={(e) => {
              setReference(e.target.value);
              setItem(undefined);
            }}
          />
        </label>
        <button className="cc-primary" disabled={busy || !chat.online}>
          Check status
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {item && (
        <article>
          <h2>{item.reference}</h2>
          <p>
            {item.status} � {new Date(item.submitted_at).toLocaleString()}
          </p>
          {item.information_answer?.map((a, index) => (
            <article
              className="grid gap-2 rounded-xl bg-slate-50 p-4"
              key={index}
            >
              <strong>Municipal information</strong>
              <blockquote>{a.quote}</blockquote>
              <a
                href={a.source}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {a.title} · p. {a.page} · {a.version}
              </a>
            </article>
          ))}
          {item.status === "AWAITING_CONFIRMATION" && (
            <>
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "Confirm resolution and close this grievance?",
                    )
                  )
                    void load(true);
                }}
              >
                Confirm resolution
              </button>
              <button disabled={busy} onClick={() => void load(false)}>
                Dispute resolution
              </button>
            </>
          )}
          {!!item.updates?.length && (
            <section className="grid gap-2">
              <h3>Complaint updates</h3>
              {item.updates.map((u, i) => (
                <p key={i}>
                  {u.message} · {new Date(u.created_at).toLocaleString()}
                </p>
              ))}
            </section>
          )}
          <WhatsAppUpdates key={item.reference} reference={item.reference} />
        </article>
      )}
    </section>
  );
}
