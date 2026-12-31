import { useParams, useLocation } from "react-router-dom";
import { StaffGrants } from "./auth/DevRoleContext";
import { useContext, useEffect, useState } from "react";
import { json, request } from "./api/client";
import { PageHeader } from "./components/dashboard/common/PageHeader";
import { SectionCard } from "./components/dashboard/common/SectionCard";
import { MetricCard } from "./components/dashboard/common/MetricCard";
import { ErrorState } from "./components/dashboard/common/ErrorState";

type Order = {
  id: string;
  action: string;
  department_id: string;
  status: string;
  priority: string;
  due_at: string;
  revision: number;
  prerequisite_ids: string[];
};
type Insight = {
  reference: string;
  recommended_solution: string | null;
  historical_ids: string[];
  rationale: string | null;
  confidence: number | null;
  possible_cause: string | null;
  sla: { level: string; score: number; reasons: string[] } | null;
};
type Evidence = {
  approval_block?: string | null;
  review_allowed?: boolean;
  id: string;
  stage: string;
  assessment: Record<string, unknown> | null;
};
type Issue = {
  area: string;
  category: string;
  department: string;
  status: string;
  elapsed_days: number;
};
type Analytics = {
  start: string;
  end: string;
  grievances: number;
  incidents: number;
  overdue: number;
  at_risk: number;
  completed: number;
  mean_resolution_hours: number | null;
};
type Health = {
  as_of: string;
  demo_mode: boolean;
  jobs_pending: number | null;
  agent_calls: number | null;
  tokens: number | null;
  estimated_cost_usd: number | null;
  delivery_mode: string;
};
type Page<T> = { items: T[]; total: number; page_size?: number };
type Hotspot = {
  area: string;
  category_id: string;
  distinct_incidents: number;
  hypothesis: string | null;
};
type Audit = {
  policy_rule: string | null;
  confidence: number | null;
  trace_id: string | null;
  actor: string;
  action: string;
  timestamp: string;
  result: string;
  correlation_id: string;
};
type Panel = "department" | "admin" | "super-admin" | "public";
type HumanReview = {
  grievance_id: string;
  reference: string;
  department_id: string;
  revision: number;
  restricted: boolean;
  review_id: string | null;
  reason: string | null;
  description: string | null;
  can_route: boolean;
};
type Data = {
  reviews?: Page<HumanReview>;
  orders?: Order[];
  analytics?: Analytics;
  hotspots?: Page<Hotspot>;
  audit?: Page<Audit>;
  health?: Health;
  stats?: {
    visible_issues: number;
    resolved_issues: number;
    synthetic: boolean;
    as_of: string;
  };
  issues?: Page<Issue>;
};

export const liveMode = import.meta.env.VITE_DASHBOARD_API_MODE === "real";

export function UnavailablePanel({ title }: { title: string }) {
  return (
    <SectionCard title={title}>
      <p>This workflow is not available through the current backend API.</p>
    </SectionCard>
  );
}

function Metrics({
  values,
}: {
  values: [string, number | null | undefined][];
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
        gap: 12,
        marginBottom: 20,
      }}
    >
      {values.map(([label, value]) => (
        <MetricCard key={label} label={label} value={value} />
      ))}
    </div>
  );
}

function EvidencePreview({ path, stage }: { path: string; stage: string }) {
  const [src, setSrc] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    let url = "";
    request(path)
      .then((r) => r.blob())
      .then((blob) => {
        if (!active) return;
        if (!["image/png", "image/jpeg", "image/webp"].includes(blob.type))
          throw new Error();
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  return error ? (
    <p role="alert">Preview unavailable</p>
  ) : src ? (
    <img
      src={src}
      className="max-h-64 rounded-xl object-contain"
      alt={stage + " evidence"}
    />
  ) : (
    <p>Loading image…</p>
  );
}
function OrderDetails({
  order,
  refresh,
}: {
  order: Order;
  refresh: () => void;
}) {
  const grants = useContext(StaffGrants);
  const canManage = grants.some(
    (g) =>
      g.department_id === order.department_id &&
      ["officer", "supervisor", "senior_officer"].includes(g.role),
  );
  const reviewAllowed = grants.some(
    (g) =>
      (g.role === "reviewer" && g.department_id === null) ||
      (g.department_id === order.department_id &&
        ["supervisor", "senior_officer"].includes(g.role)),
  );
  const [insights, setInsights] = useState<Insight[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState<File>();
  const [destination, setDestination] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/work-orders/${order.id}`;
  useEffect(() => {
    let active = true;
    setInsights([]);
    json<Insight[]>(base + "/intelligence")
      .then((rows) => {
        if (active) setInsights(rows);
      })
      .catch(() => {
        if (active) setError("Decision details unavailable");
      });
    json<Evidence[]>(base + "/evidence")
      .then((v) => {
        if (active) setEvidence(v);
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, [base, order.revision]);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      setError("");
      refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      {error && <p role="alert">{error}</p>}
      {insights.map((i) => (
        <article
          key={i.reference}
          className="my-3 grid gap-2 rounded-xl bg-slate-50 p-4 text-slate-900"
        >
          <h3 className="font-bold">Officer briefing · {i.reference}</h3>
          <p>
            <strong>Recommended solution</strong>{" "}
            {i.recommended_solution || "No recommendation recorded"}
          </p>
          <p>
            <strong>Historical grievances</strong>{" "}
            {i.historical_ids.join(", ") || "No cited matches"}
          </p>
          <p>
            <strong>Decision explanation</strong> {i.rationale || "Unavailable"}
          </p>
          <p>
            <strong>Confidence</strong>{" "}
            {i.confidence == null
              ? "Unavailable"
              : Math.round(i.confidence * 100) + "%"}
          </p>
          <p>
            <strong>Possible root cause</strong> {i.possible_cause || "Unknown"}
          </p>
          {i.sla && (
            <p>
              <strong>SLA risk</strong> {i.sla.level} · {i.sla.score} ·{" "}
              {i.sla.reasons.join(" · ")}
            </p>
          )}
        </article>
      ))}
      <p>
        Prerequisites{" "}
        {order.prerequisite_ids.length
          ? order.prerequisite_ids.join(", ")
          : "None"}
      </p>
      {canManage && order.status === "READY" && (
        <button
          disabled={busy}
          onClick={() =>
            void run(() =>
              json(base + "/status", {
                method: "PATCH",
                body: JSON.stringify({
                  revision: order.revision,
                  status: "IN_PROGRESS",
                }),
              }),
            )
          }
        >
          Start work
        </button>
      )}
      {canManage && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(() =>
              json(base + "/transfer", {
                method: "POST",
                body: JSON.stringify({
                  revision: order.revision,
                  destination,
                  reason,
                }),
              }),
            );
          }}
        >
          <label>
            Destination department ID{" "}
            <input
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </label>
          <label>
            Transfer or evidence review reason{" "}
            <input
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button disabled={busy}>Request transfer</button>
        </form>
      )}
      {reviewAllowed && !canManage && order.status === "EVIDENCE_REVIEW" && (
        <label>
          Evidence review reason{" "}
          <input value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      )}
      <h3>Evidence</h3>
      {!evidence.length && !error && <p>No evidence loaded for this order.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {evidence.map((item) => (
          <div
            key={item.id}
            className="grid content-start gap-3 rounded-xl border border-slate-200 p-4"
          >
            <EvidencePreview
              stage={item.stage}
              path={base + `/evidence/${item.id}/image`}
            />
            {item.approval_block && (
              <p role="alert" className="text-red-800">
                {item.approval_block}
              </p>
            )}
            {item.assessment?.visual &&
            typeof item.assessment.visual === "object" ? (
              <section className="grid gap-2">
                <strong>Gemini visual assessment</strong>
                {Object.entries(item.assessment.visual).map(([key, value]) => (
                  <div key={key}>
                    <strong>{key.replaceAll("_", " ")}</strong>{" "}
                    {Array.isArray(value)
                      ? value.join(" • ") || "None"
                      : String(value)}
                  </div>
                ))}
              </section>
            ) : null}
            {item.assessment && (
              <details>
                <summary>Full verification record</summary>
                <pre className="whitespace-pre-wrap break-words">
                  {JSON.stringify(item.assessment, null, 2)}
                </pre>
              </details>
            )}
            {item.assessment?.decision === "HUMAN_REVIEW" && (
              <p className="nc-tag" data-state="EVIDENCE_REVIEW">
                Human review required
              </p>
            )}
            {Array.isArray(item.assessment?.flags) &&
              item.assessment.flags.length > 0 && (
                <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
                  Review flags ·{" "}
                  {item.assessment.flags
                    .filter((f) => typeof f === "string")
                    .join(", ")
                    .replaceAll("_", " ")}
                </p>
              )}
            <p>
              {item.stage} · {item.id}
            </p>
            <button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const blob = await (
                    await request(base + `/evidence/${item.id}/image`)
                  ).blob();
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = "evidence";
                  link.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                })
              }
            >
              Download authorized image
            </button>
            {reviewAllowed &&
              item.review_allowed &&
              order.status === "EVIDENCE_REVIEW" &&
              item.stage === "AFTER" &&
              item.assessment?.submission_revision === order.revision && (
                <>
                  <button
                    disabled={busy || !reason.trim() || !!item.approval_block}
                    onClick={() =>
                      void run(() =>
                        json(base + `/evidence/${item.id}/review`, {
                          method: "POST",
                          body: JSON.stringify({
                            revision: order.revision,
                            approve: true,
                            reason,
                          }),
                        }),
                      )
                    }
                  >
                    Approve with reason above
                  </button>
                  <button
                    disabled={busy || !reason.trim()}
                    onClick={() =>
                      void run(() =>
                        json(base + `/evidence/${item.id}/review`, {
                          method: "POST",
                          body: JSON.stringify({
                            revision: order.revision,
                            approve: false,
                            reason,
                          }),
                        }),
                      )
                    }
                  >
                    Return for rework
                  </button>
                </>
              )}
          </div>
        ))}
      </div>
      {canManage && order.status === "IN_PROGRESS" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (file)
              void run(() =>
                request(
                  base +
                    `/evidence?revision=${order.revision}&visual_consent=${consent}`,
                  {
                    method: "POST",
                    headers: { "Content-Type": file.type },
                    body: file,
                  },
                ),
              );
          }}
        >
          <label>
            Evidence image{" "}
            <input
              type="file"
              accept="image/jpeg,image/png"
              required
              onChange={(e) => setFile(e.target.files?.[0])}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            Allow visual assessment
          </label>
          <button disabled={busy || !file}>Upload evidence</button>
        </form>
      )}
    </section>
  );
}

function DepartmentReviewCard({
  entry,
  reload,
}: {
  entry: HumanReview;
  reload: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function act(
    action: "APPROVE_ROUTING" | "REJECT_PROPOSAL" | "ACKNOWLEDGE",
  ) {
    setBusy(true);
    setError("");
    try {
      const route =
        action === "ACKNOWLEDGE"
          ? `/department/reviews/${entry.grievance_id}/acknowledge`
          : `/department/reviews/${entry.review_id}/decision`;
      await json(route, {
        method: "POST",
        body: JSON.stringify({
          revision: entry.revision,
          reason: reason.trim(),
          ...(action === "ACKNOWLEDGE" ? {} : { action }),
        }),
      });
      reload();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="grid gap-2 rounded-xl border border-slate-200 p-4">
      <strong>
        {entry.reference} · {entry.department_id}
      </strong>
      {entry.description && <p>{entry.description}</p>}
      {entry.reason && <p>{entry.reason.replaceAll("_", " ")}</p>}
      {entry.restricted && (
        <p>Restricted case. The complaint stays open after acknowledgement.</p>
      )}
      <label>
        Review reason{" "}
        <input
          value={reason}
          maxLength={500}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {entry.can_route ? (
          <>
            <button
              type="button"
              disabled={busy || reason.trim().length < 3}
              onClick={() => void act("APPROVE_ROUTING")}
            >
              Approve routing
            </button>
            <button
              type="button"
              disabled={busy || reason.trim().length < 3}
              onClick={() => void act("REJECT_PROPOSAL")}
            >
              Return proposal
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy || reason.trim().length < 3}
            onClick={() => void act("ACKNOWLEDGE")}
          >
            Record review
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </article>
  );
}

export function LivePanel({ panel }: { panel: Panel }) {
  const { pathname } = useLocation();
  return <PanelContent key={pathname} panel={panel} />;
}
function PanelContent({ panel }: { panel: Panel }) {
  const [data, setData] = useState<Data>({});
  const reviewer = useContext(StaffGrants).some(
    (grant) => grant.role === "reviewer" && grant.department_id === null,
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tick, refresh] = useState(0);
  const { id } = useParams();
  const { pathname } = useLocation();
  const [selected, select] = useState(id ?? "");
  useEffect(() => select(id ?? ""), [id]);
  const [page, setPage] = useState(1);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData({});
    const load = async (): Promise<Data> => {
      if (panel === "department") {
        const [orders, reviews] = await Promise.all([
          json<Order[]>("/work-orders"),
          reviewer
            ? json<Page<HumanReview>>(`/department/reviews?page=${page}`)
            : Promise.resolve(undefined),
        ]);
        return {
          reviews,
          orders:
            pathname === "/department/review"
              ? orders.filter((o) => o.status === "EVIDENCE_REVIEW")
              : orders,
        };
      }
      if (panel === "admin") {
        if (pathname.endsWith("/hotspots"))
          return {
            hotspots: await json<Page<Hotspot>>("/admin/hotspots?page=" + page),
          };
        const [analytics, hotspots, audit] = await Promise.all([
          json<Analytics>("/admin/analytics"),
          json<Page<Hotspot>>("/admin/hotspots"),
          json<Page<Audit>>(`/admin/audit-logs?page=${page}`),
        ]);
        return { analytics, hotspots, audit };
      }
      if (panel === "super-admin")
        return { health: await json<Health>("/super-admin/health") };
      const [stats, issues] = await Promise.all([
        json<NonNullable<Data["stats"]>>("/public/stats"),
        json<Page<Issue>>(`/public/grievances?page=${page}`),
      ]);
      return { stats, issues };
    };
    load()
      .then((v) => {
        if (active) setData(v);
      })
      .catch((e) => {
        if (active) setError(String(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [panel, tick, page, pathname, reviewer]);
  const reload = () => refresh((n) => n + 1);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const reviewOnly = pathname.endsWith("/review");
  const statuses = reviewOnly
    ? ["EVIDENCE_REVIEW"]
    : ["READY", "BLOCKED", "IN_PROGRESS", "EVIDENCE_REVIEW", "COMPLETED"];
  useEffect(() => {
    setQuery("");
    setFilter("");
  }, [pathname]);
  const matches = (...values: string[]) =>
    values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const orders =
    data.orders?.filter(
      (o) =>
        matches(o.action, o.department_id, o.id, o.priority) &&
        (!filter || filter === o.status),
    ) ?? [];
  const issues =
    data.issues?.items.filter(
      (i) =>
        matches(i.area, i.category, i.department) &&
        (!filter || i.status === filter),
    ) ?? [];
  const titles = {
    public:
      pathname === "/public/issues"
        ? "Public issue directory"
        : "Public transparency",
    department: pathname.endsWith("/review")
      ? "Evidence review"
      : "Department work orders",
    admin: pathname.endsWith("/hotspots")
      ? "Recurring hotspots"
      : "Grievance overview",
    "super-admin": pathname.endsWith("demo-clock")
      ? "Demo clock"
      : pathname.endsWith("observability")
        ? "AI usage and service health"
        : "Service health",
  };
  const subtitles = {
    public: "Explore anonymous reports by area and department.",
    department: "Start ready work, resolve dependencies and verify repairs.",
    admin: "Review delays and recurring issues over the last 30 days.",
    "super-admin": "Monitor agent usage, delivery and pending jobs.",
  };
  return (
    <div className="nc-live">
      <div className="nc-live-head">
        <PageHeader
          title={reviewer ? "My review queue" : titles[panel]}
          subtitle={
            reviewer
              ? "Review assigned complaints and repair evidence."
              : subtitles[panel]
          }
        />
        <button disabled={loading} onClick={reload}>
          Refresh
        </button>
      </div>
      {loading && (
        <p role="status" className="rounded-xl bg-white p-6">
          Loading…
        </p>
      )}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data.reviews && (
        <SectionCard title="Human review">
          {data.reviews.items.length === 0 && (
            <p>No human-review cases are assigned to you.</p>
          )}
          <div className="grid gap-3">
            {data.reviews.items.map((entry) => (
              <DepartmentReviewCard
                key={entry.grievance_id}
                entry={entry}
                reload={reload}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {page > 1 && (
              <button type="button" onClick={() => setPage(page - 1)}>
                Previous
              </button>
            )}
            {page * (data.reviews.page_size ?? 20) < data.reviews.total && (
              <button type="button" onClick={() => setPage(page + 1)}>
                Next
              </button>
            )}
          </div>
        </SectionCard>
      )}
      {data.orders && (
        <SectionCard
          title={
            reviewer ? "Assigned repair evidence" : "Department work board"
          }
        >
          <div className="nc-tools">
            <input
              type="search"
              aria-label="Search work orders"
              placeholder="Search by action, priority or ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {!reviewOnly && (
              <select
                aria-label="Filter work orders by status"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                {statuses.map((v) => (
                  <option key={v} value={v}>
                    {v.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            )}
            <span>{orders.length} orders</span>
          </div>
          {!orders.length ? (
            <p>
              {query || filter
                ? "No matching orders."
                : "No authorized work orders."}
            </p>
          ) : (
            <div className="nc-board" data-single={reviewOnly || !!filter}>
              {statuses
                .filter((v) => !filter || v === filter)
                .map((status) => {
                  const group = orders.filter((o) => o.status === status);
                  return (
                    <section key={status}>
                      <h3>
                        <span className="nc-tag" data-state={status}>
                          {status.replaceAll("_", " ")}
                        </span>{" "}
                        {group.length}
                      </h3>
                      {group.length === 0 && <small>No orders</small>}
                      {group.map((o) => (
                        <article key={o.id} style={{ padding: 14 }}>
                          <small>
                            {o.department_id} · {o.priority}
                          </small>
                          <strong>{o.action}</strong>
                          <p>
                            {o.status !== "COMPLETED" &&
                              Date.parse(o.due_at) < Date.now() && (
                                <b className="text-red-700">Overdue · </b>
                              )}
                            Due {new Date(o.due_at).toLocaleString()}
                          </p>
                          <button
                            aria-expanded={selected === o.id}
                            onClick={() =>
                              select(selected === o.id ? "" : o.id)
                            }
                          >
                            {selected === o.id ? "Close" : "Work order details"}
                          </button>
                        </article>
                      ))}
                    </section>
                  );
                })}
            </div>
          )}
          {orders
            .filter((o) => o.id === selected)
            .map((o) => (
              <div key={o.id} className="mt-4 border-t border-slate-200 pt-3">
                <h3>
                  {o.action} · {o.id}
                </h3>
                <OrderDetails order={o} refresh={reload} />
              </div>
            ))}
          {orders
            .filter(
              (o) =>
                ![
                  "READY",
                  "BLOCKED",
                  "IN_PROGRESS",
                  "EVIDENCE_REVIEW",
                  "COMPLETED",
                ].includes(o.status),
            )
            .map((o) => (
              <p key={o.id}>
                {o.action} · {o.status}
              </p>
            ))}
        </SectionCard>
      )}
      {data.analytics && (
        <>
          <Metrics
            values={[
              ["Grievances", data.analytics.grievances],
              ["Incidents", data.analytics.incidents],
              ["Overdue", data.analytics.overdue],
              ["At risk", data.analytics.at_risk],
              ["Completed", data.analytics.completed],
              ["Mean resolution hours", data.analytics.mean_resolution_hours],
            ]}
          />
        </>
      )}
      {data.hotspots && (
        <SectionCard title="Recurring hotspots">
          {!data.hotspots?.items.length && (
            <p>No recurring hotspots in this period.</p>
          )}
          {data.hotspots?.items.map((h, i) => (
            <div key={i} className="nc-row">
              <div>
                <strong>
                  {h.area} · {h.category_id}
                </strong>
                {h.hypothesis && <small>Possible cause · {h.hypothesis}</small>}
                <progress
                  aria-label={h.area + " incident count"}
                  value={h.distinct_incidents}
                  max={Math.max(
                    1,
                    ...(data.hotspots?.items ?? []).map(
                      (v) => v.distinct_incidents,
                    ),
                  )}
                />
              </div>
              <b>{h.distinct_incidents} incidents</b>
            </div>
          ))}
        </SectionCard>
      )}
      {data.audit && (
        <SectionCard title="Audit log">
          {!data.audit?.items.length && <p>No audit activity recorded.</p>}
          {data.audit?.items.map((a, i) => (
            <div key={i} className="nc-row">
              <div>
                <strong>{a.action}</strong>
                <details>
                  <summary>Decision details</summary>
                  <small>
                    Rule · {a.policy_rule ?? "Unavailable"} · Confidence ·{" "}
                    {a.confidence === null
                      ? "Unavailable"
                      : (a.confidence * 100).toFixed(1) + "%"}
                  </small>
                  <small>Correlation · {a.correlation_id}</small>
                  {a.trace_id && <small>Trace · {a.trace_id}</small>}
                </details>
                <small>
                  {a.actor} · {new Date(a.timestamp).toLocaleString()}
                </small>
              </div>
              <span className="nc-tag">{a.result}</span>
            </div>
          ))}
        </SectionCard>
      )}
      {data.health && (
        <>
          <Metrics
            values={[
              ["Structured calls (24h)", data.health.agent_calls],
              ["Tokens (24h)", data.health.tokens],
              ["Estimated USD (24h)", data.health.estimated_cost_usd],
              ["Pending jobs", data.health.jobs_pending],
            ]}
          />
          <SectionCard title="Service configuration">
            <p>Updated · {new Date(data.health.as_of).toLocaleString()}</p>
            <p>Delivery mode · {data.health.delivery_mode}</p>
            <p>Demo mode · {String(data.health.demo_mode)}</p>
            {pathname === "/super-admin/demo-clock" && (
              <p>
                {data.health.demo_mode
                  ? "Only designated synthetic demo cases can be advanced."
                  : "The backend has disabled the demo clock. No time changes are available."}
              </p>
            )}
            {pathname === "/super-admin/demo-clock" &&
              data.health.demo_mode && <ClockControl />}
          </SectionCard>
        </>
      )}
      {data.stats && (
        <>
          <SectionCard title="Grievance resolution">
            <small>
              {data.stats.synthetic ? "Synthetic demonstration data · " : ""}
              Updated {new Date(data.stats.as_of).toLocaleString()}
            </small>
            <div className="nc-row">
              <div>
                <strong className="text-2xl">
                  {data.stats.resolved_issues} of {data.stats.visible_issues}
                </strong>{" "}
                visible grievances resolved
                {data.stats.visible_issues > 0 && (
                  <progress
                    aria-label="Resolved grievances"
                    max={data.stats.visible_issues}
                    value={data.stats.resolved_issues}
                  />
                )}
              </div>
              {data.stats.visible_issues > 0 && (
                <strong className="text-3xl text-teal-700">
                  {Math.round(
                    (100 * data.stats.resolved_issues) /
                      data.stats.visible_issues,
                  )}
                  %
                </strong>
              )}
            </div>
          </SectionCard>
          <SectionCard title="Anonymous issue groups">
            <p>
              Reports with the same area, category, department and status are
              grouped to protect privacy. Small groups are hidden.
            </p>
            <div className="nc-tools">
              <input
                type="search"
                aria-label="Search this page"
                placeholder="Search this page by area or service"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                aria-label="Status on this page"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="RESOLVED">Resolved</option>
              </select>
              <small>{issues.length} groups on this page</small>
            </div>
            {!issues.length && (
              <p role="status">
                {query || filter
                  ? "No matches on this page."
                  : "No public groups meet the privacy threshold yet."}
              </p>
            )}
            {issues.map((i, n) => (
              <div key={n} className="nc-row">
                <div>
                  <strong>{i.category}</strong>
                  <small>{i.area}</small>
                </div>
                <div>
                  {i.department}
                  <small>Median age · {i.elapsed_days} days</small>
                </div>
                <span className="nc-tag" data-state={i.status}>
                  {i.status.replaceAll("_", " ")}
                </span>
              </div>
            ))}
          </SectionCard>
        </>
      )}
      {(data.issues || data.audit || data.hotspots) && (
        <nav>
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>{" "}
          Page {page}{" "}
          <button
            disabled={
              page * 20 >=
              (data.issues?.total ??
                data.audit?.total ??
                data.hotspots?.total ??
                0)
            }
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

function ClockControl() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const hours = Number(data.get("hours"));
        const id = String(data.get("id")).trim();
        if (
          busy ||
          !window.confirm(
            `Advance demo time by ${hours} hours and evaluate ${id}? This may trigger escalation.`,
          )
        )
          return;
        setBusy(true);
        setNotice("");
        try {
          const result = await json<{
            offset_hours: number;
            effective_time: string;
            results: Record<string, number>;
          }>("/demo/clock/advance", {
            method: "POST",
            body: JSON.stringify({ grievance_ids: [id], hours }),
          });
          setNotice(
            `Effective time ${result.effective_time} (offset ${result.offset_hours} hours) · ${Object.entries(
              result.results,
            )
              .map(([key, n]) => key + " " + n)
              .join(" · ")}`,
          );
        } catch {
          setNotice(
            "Could not confirm the advance. Check the clock before retrying.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Demo grievance UUID
        <input
          required
          name="id"
          pattern="[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}"
        />
      </label>
      <label>
        Hours
        <input
          required
          name="hours"
          type="number"
          min="1"
          max="720"
          defaultValue="1"
        />
      </label>
      <button disabled={busy}>Advance demo clock</button>
      <p role="status">{notice}</p>
    </form>
  );
}
