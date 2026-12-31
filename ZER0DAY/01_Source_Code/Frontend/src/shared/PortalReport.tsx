import { useEffect, useState } from "react";
import { json } from "./api/client";
import { SectionCard } from "./components/dashboard/common/SectionCard";
import { PageHeader } from "./components/dashboard/common/PageHeader";

type Rule = {
  responsible_department_id: string;
  sequence: number;
  category_id: string;
  category: string;
  subcategory: string;
  responsible_department: string;
  sla_days: number;
  default_priority: string;
  required_fields: string[];
  sensitive: boolean;
  identity_hiding: boolean;
  auto_resolution_allowed: boolean;
};
type Delivery = {
  id: string;
  channel: string;
  status: string;
  attempts: number;
  last_outcome: string | null;
  next_attempt_at: string | null;
};
type Execution = {
  id: string;
  action: string;
  created_at: string;
  result: string;
  confidence: number | null;
  trace_id: string | null;
  rule: string | null;
};
type Performance = {
  department_id: string;
  department_name: string;
  total: number;
  completed: number;
  overdue: number;
  reviewing: number;
};
type Row =
  | Delivery
  | Execution
  | Performance
  | Rule
  | {
      review_id: string | null;
      revision: number;
      routing: string | null;
      reason: string | null;
      priority: string;
      submitted_at: string;
      due_at: string;
    }
  | {
      created_at: string;
      level: number;
      old_due_at: string;
      new_due_at: string;
    }
  | { id: string; kind: string; status: string; due_at: string }
  | {
      action: string;
      timestamp: string;
      result: string;
      trace_id: string | null;
    };
type Result = { items: Row[]; total: number; page: number; page_size: number };
const reports = {
  performance: [
    "/admin/performance",
    "Department performance",
    "All work orders by department. Overdue counts exclude completed work.",
  ],
  notifications: [
    "/super-admin/notifications",
    "Notification delivery",
    "Recipients are hidden. Retries return to the worker queue.",
  ],
  executions: [
    "/super-admin/agents/executions",
    "AI executions",
    "Recorded AI actions with optional Langfuse observations.",
  ],
  reviews: [
    "/admin/reviews",
    "Human review queue",
    "Ordered by deadline. Case details and decisions are restricted.",
  ],
  policies: [
    "/admin/policies/active",
    "Active category policies",
    "Validate changes before publishing. Existing grievance deadlines stay unchanged.",
  ],
  sla: [
    "/admin/sla-config",
    "SLA configuration",
    "Resolution deadlines and responsible departments by category.",
  ],
  escalations: [
    "/admin/escalations",
    "Escalation history",
    "Deadline changes, newest first. Citizen identities are hidden.",
  ],
  jobs: [
    "/super-admin/jobs",
    "Scheduled jobs",
    "Pending, processing and retry jobs appear first.",
  ],
  events: [
    "/super-admin/audit-logs",
    "Technical audit log",
    "Sanitized events and available trace identifiers.",
  ],
} as const;
type Report = keyof typeof reports;
const date = (s: string) => new Date(s).toLocaleString();
type Done = (message: string) => void;
async function explain(err: unknown) {
  if (err instanceof Error && err.cause instanceof Response) {
    const body = await err.cause.json().catch(() => null);
    if (typeof body?.detail === "string") return body.detail;
    if (err.cause.status === 422) return "Check the entered values.";
  }
  return "Could not confirm this operation. Refresh before retrying.";
}
function Command({
  path,
  body,
  label,
  done,
}: {
  path: string;
  body: object;
  label: string;
  done: Done;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <>
      <button
        disabled={busy}
        onClick={async () => {
          if (!window.confirm(label + "?")) return;
          setBusy(true);
          setError("");
          try {
            const result = await json<{ status: string }>(path, {
              method: "POST",
              body: JSON.stringify(body),
            });
            done("Updated · " + result.status);
          } catch (e) {
            setError(await explain(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {label}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
type Trace = {
  state: string;
  spans: {
    name: string;
    type: string;
    start_time: string;
    end_time: string | null;
    tokens: number | null;
    cost: number | null;
  }[];
};
function ExecutionDetails({ r }: { r: Execution }) {
  const [trace, setTrace] = useState<Trace>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="nc-row">
      <div>
        <strong>
          {r.action} · {r.result}
        </strong>
        <small>
          {date(r.created_at)} · {r.rule ?? "No rule recorded"} · Confidence{" "}
          {r.confidence === null
            ? "unavailable"
            : Math.round(100 * r.confidence) + "%"}
        </small>
        <small>{r.trace_id ?? "No linked trace"}</small>
        <button
          disabled={busy}
          onClick={async () => {
            if (trace) {
              setTrace(undefined);
              return;
            }
            setBusy(true);
            setError("");
            try {
              setTrace(
                await json<Trace>(
                  "/super-admin/agents/executions/" + r.id + "/trace",
                ),
              );
            } catch (e) {
              setError(await explain(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Loading…" : trace ? "Close details" : "Trace details"}
        </button>
        {error && <p role="alert">{error}</p>}
        {trace && (
          <>
            <p>{trace.state}</p>
            {trace.spans.map((v, i) => (
              <p key={i}>
                {v.name} · {v.type} ·{" "}
                {v.end_time
                  ? Date.parse(v.end_time) - Date.parse(v.start_time) + " ms"
                  : "Timing unavailable"}{" "}
                · {v.tokens ?? "—"} tokens · {v.cost ?? "—"} USD
              </p>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
type Preview = { checksum: string; version: number; changes: string[] };
function Editor({ r, sla, done }: { r: Rule; sla: boolean; done: Done }) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [preview, setPreview] = useState<Preview>(),
    [departments, setDepartments] = useState<
      { department_id: string; department_name: string }[]
    >([]);
  return (
    <>
      <button
        onClick={async () => {
          setOpen(!open);
          setPreview(undefined);
          setError("");
          if (!open && !sla && !departments.length) {
            try {
              setDepartments(await json("/admin/departments"));
            } catch (e) {
              setError(await explain(e));
            }
          }
        }}
      >
        {open ? "Close editor" : sla ? "Edit SLA" : "Edit policy"}
      </button>
      {open && (
        <form
          onChange={() => setPreview(undefined)}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const d = new FormData(e.currentTarget);
            const body = {
              expected_version: r.sequence,
              category_id: r.category_id,
              department_id: d.get("department") || r.responsible_department_id,
              sla_days: Number(d.get("days")),
              priority: d.get("priority") || r.default_priority,
              required_fields: sla ? r.required_fields : d.getAll("field"),
              ...(preview ? { checksum: preview.checksum } : {}),
            };
            if (
              preview &&
              !window.confirm(
                "Publish policy version " +
                  preview.version +
                  " for new submissions?",
              )
            )
              return;
            setBusy(true);
            setError("");
            try {
              const res = await json<Preview>(
                "/admin/policies/" + (preview ? "apply" : "validate"),
                { method: "POST", body: JSON.stringify(body) },
              );
              if (preview) done("Published policy version " + res.version);
              else setPreview(res);
            } catch (e) {
              setError(await explain(e));
              setPreview(undefined);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Deadline in days
            <input
              type="number"
              name="days"
              min={1}
              max={365}
              required
              defaultValue={r.sla_days}
            />
          </label>
          {!sla && (
            <>
              <label>
                Department
                <select
                  key={departments.length}
                  disabled={r.sensitive || r.identity_hiding}
                  name="department"
                  defaultValue={r.responsible_department_id}
                >
                  {departments.map((d) => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Default priority
                <select name="priority" defaultValue={r.default_priority}>
                  {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <fieldset>
                <legend>Additional required fields</legend>
                {[
                  "duration",
                  "severity",
                  "affected_population",
                  "attachments",
                ].map((v) => (
                  <label key={v} style={{ display: "flex" }}>
                    <input
                      type="checkbox"
                      name="field"
                      value={v}
                      defaultChecked={r.required_fields.includes(v)}
                    />
                    {v.replaceAll("_", " ")}
                  </label>
                ))}
              </fieldset>
            </>
          )}
          {preview && (
            <div role="status">
              <strong>Version {preview.version}</strong>
              {preview.changes.map((v) => (
                <p key={v}>{v}</p>
              ))}
            </div>
          )}
          <button disabled={busy || (!sla && !departments.length)}>
            {preview ? "Apply changes" : "Validate and preview"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function ReportRow({ r, sla, done }: { r: Row; sla: boolean; done: Done }) {
  const [reason, setReason] = useState("");
  if ("channel" in r)
    return (
      <div className="nc-row">
        <div>
          <strong>
            {r.channel} · {r.status}
          </strong>
          <small>
            {r.attempts} attempts · Last outcome {r.last_outcome ?? "none"} ·
            Next attempt{" "}
            {r.next_attempt_at ? date(r.next_attempt_at) : "unscheduled"}
          </small>
        </div>
        {["PENDING", "RETRY"].includes(r.status) && (
          <Command
            label="Cancel delivery"
            path={"/super-admin/notifications/" + r.id}
            body={{ action: "cancel", attempts: r.attempts }}
            done={done}
          />
        )}
        {r.status === "FAILED" &&
          r.attempts < 4 &&
          r.last_outcome === "FAILED" && (
            <Command
              label="Queue retry"
              path={"/super-admin/notifications/" + r.id}
              body={{ action: "retry", attempts: r.attempts }}
              done={done}
            />
          )}
      </div>
    );
  if ("department_name" in r)
    return (
      <div className="nc-row">
        <div>
          <strong>{r.department_name}</strong>
          <small>
            {r.completed} completed of {r.total} · {r.reviewing} in evidence
            review
          </small>
          {r.total > 0 && (
            <progress
              aria-label={r.department_name + " completed"}
              max={r.total}
              value={r.completed}
            />
          )}
        </div>
        <span className="nc-tag" data-state={r.overdue ? "BLOCKED" : "READY"}>
          {r.overdue} overdue
        </span>
      </div>
    );
  if ("trace_id" in r && "created_at" in r) return <ExecutionDetails r={r} />;

  if ("category_id" in r)
    return (
      <div className="nc-row">
        <div>
          <strong>
            {r.category_id} · {r.subcategory}
          </strong>
          <small>
            {r.category} · {r.responsible_department}
          </small>
          <small>
            Version {r.sequence} · {r.default_priority} priority
          </small>
          <Editor r={r} sla={sla} done={done} />
          {!sla && (
            <details>
              <summary>Policy details</summary>
              <p>
                Additional fields · {r.required_fields.join(", ") || "None"}
              </p>
              <p>
                Identity hidden · {r.identity_hiding ? "Yes" : "No"} · Sensitive
                · {r.sensitive ? "Yes" : "No"}
              </p>
              <p>
                Automatic resolution permitted by category ·{" "}
                {r.auto_resolution_allowed ? "Yes" : "No"}
              </p>
            </details>
          )}
        </div>
        <span className="nc-tag">
          {r.sla_days} {r.sla_days === 1 ? "day" : "days"}
        </span>
      </div>
    );
  let label, detail, badge;
  if ("priority" in r) {
    label = r.priority + " priority";
    detail = "Received " + date(r.submitted_at) + " · Due " + date(r.due_at);
    badge = Date.parse(r.due_at) < Date.now() ? "Overdue" : "Awaiting review";
  } else if ("level" in r) {
    label = "Level " + r.level + " · " + date(r.created_at);
    detail = "Previous deadline " + date(r.old_due_at);
    badge = "New deadline " + date(r.new_due_at);
  } else if ("kind" in r) {
    label = r.kind;
    detail = "Due " + date(r.due_at);
    badge = r.status;
  } else {
    label = r.action;
    detail = date(r.timestamp) + (r.trace_id ? " · Trace " + r.trace_id : "");
    badge = r.result;
  }
  return (
    <div className="nc-row">
      <div>
        <strong>{label}</strong>
        <small>{detail}</small>
        {"priority" in r &&
          (r.review_id ? (
            <>
              <p>
                {r.routing} · {r.reason}
              </p>
              <label>
                Decision reason
                <input
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain the routing decision"
                />
              </label>
              {reason.trim().length >= 3 && (
                <div className="nc-actions">
                  {["APPROVE_ROUTING", "REJECT_PROPOSAL"].map((action) => (
                    <Command
                      key={action}
                      done={done}
                      label={
                        action === "APPROVE_ROUTING"
                          ? "Approve routing and create work"
                          : "Reject proposal and return for review"
                      }
                      path={"/admin/reviews/" + r.review_id + "/decision"}
                      body={{ action, revision: r.revision, reason }}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <p>Restricted or escalated case. Specialist review required.</p>
          ))}
        {"kind" in r &&
          r.status === "FAILED" &&
          r.kind === "SLA_NOTIFICATION" && (
            <Command
              done={done}
              path={"/super-admin/jobs/" + r.id + "/retry"}
              body={{}}
              label="Retry failed job"
            />
          )}
      </div>
      <span className="nc-tag">{badge}</span>
    </div>
  );
}
export function PortalReport({ report }: { report: Report }) {
  return <ReportList key={report} report={report} />;
}
function ReportList({ report }: { report: Report }) {
  const [notice, setNotice] = useState("");
  const [path, title, subtitle] = reports[report];
  const [page, setPage] = useState(1);
  const [tick, reload] = useState(0);
  const [data, setData] = useState<Result>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setError("");
    setData(undefined);
    (report === "performance"
      ? json<Performance[]>(path).then((items) => ({
          items,
          total: items.length,
          page: 1,
          page_size: items.length,
        }))
      : json<Result>(path + "?page=" + page + "&page_size=20")
    )
      .then((r) => {
        if (active) setData(r);
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, [path, page, tick]);
  return (
    <div className="nc-live">
      <div className="nc-live-head">
        <PageHeader title={title} subtitle={subtitle} />
        <button onClick={() => reload((t) => t + 1)}>Refresh</button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Loading…</p>
      ) : (
        <>
          <SectionCard
            title={data.total === 1 ? "1 record" : data.total + " records"}
          >
            {data.items.length ? (
              data.items.map((r, i) => (
                <ReportRow
                  key={i}
                  done={(message) => {
                    setNotice(message);
                    reload((n) => n + 1);
                  }}
                  r={r}
                  sla={report === "sla"}
                />
              ))
            ) : (
              <p>No records on this page.</p>
            )}
          </SectionCard>
          <nav aria-label="Report pages">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            Page {page}
            <button
              disabled={page * data.page_size >= data.total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
