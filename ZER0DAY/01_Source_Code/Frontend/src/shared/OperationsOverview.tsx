import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { json } from "./api/client";
import "./operations-overview.css";

type Page<T> = { items: T[]; total: number };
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
type Review = {
  review_id: string | null;
  priority: string;
  reason: string | null;
  routing: string | null;
  due_at: string;
};
type Performance = {
  department_id: string;
  department_name: string;
  total: number;
  completed: number;
  overdue: number;
  reviewing: number;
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
type Job = { id: string; kind: string; status: string; due_at: string };
type Delivery = {
  id: string;
  channel: string;
  status: string;
  attempts: number;
};
type Execution = {
  id: string;
  action: string;
  result: string;
  created_at: string;
};
type AdminData = {
  analytics: Analytics;
  reviews: Page<Review>;
  performance: Performance[];
};
type TechnicalData = {
  health: Health;
  jobs: Page<Job>;
  deliveries: Page<Delivery>;
  executions: Page<Execution>;
};

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}
function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number | null;
  tone?: string;
}) {
  return (
    <div className="ops-metric" data-tone={tone}>
      <span>{label}</span>
      <strong>{value ?? "Unavailable"}</strong>
    </div>
  );
}
function Empty({ text }: { text: string }) {
  return <p className="ops-empty">{text}</p>;
}
function Section({
  title,
  to,
  children,
}: {
  title: string;
  to: string;
  children: React.ReactNode;
}) {
  return (
    <section className="ops-section">
      <div className="ops-section-head">
        <h2>{title}</h2>
        <Link to={to}>
          View all <span aria-hidden="true">↗</span>
        </Link>
      </div>
      {children}
    </section>
  );
}

export function OperationsOverview({
  mode,
}: {
  mode: "admin" | "super-admin";
}) {
  const [data, setData] = useState<AdminData | TechnicalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const task =
      mode === "admin"
        ? Promise.all([
            json<Analytics>("/admin/analytics"),
            json<Page<Review>>("/admin/reviews?page_size=5"),
            json<Performance[]>("/admin/performance"),
          ]).then(([analytics, reviews, performance]) => ({
            analytics,
            reviews,
            performance,
          }))
        : Promise.all([
            json<Health>("/super-admin/health"),
            json<Page<Job>>("/super-admin/jobs?page_size=5"),
            json<Page<Delivery>>("/super-admin/notifications"),
            json<Page<Execution>>("/super-admin/agents/executions"),
          ]).then(([health, jobs, deliveries, executions]) => ({
            health,
            jobs,
            deliveries,
            executions,
          }));
    task
      .then((result) => {
        if (active) setData(result);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Dashboard data is unavailable.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, refresh]);

  const admin = mode === "admin" ? (data as AdminData | null) : null;
  const technical =
    mode === "super-admin" ? (data as TechnicalData | null) : null;
  return (
    <div className="ops-overview">
      <header className="ops-hero">
        <div>
          <p className="ops-eyebrow">
            {mode === "admin" ? "OPERATIONS / ADMIN" : "SYSTEM / SUPER ADMIN"}
          </p>
          <h1>
            {mode === "admin" ? "Grievance operations" : "System operations"}
          </h1>
          <p>
            {mode === "admin"
              ? "Track workload, review decisions and policy across departments."
              : "Monitor execution, background work and message delivery."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefresh((value) => value + 1)}
          disabled={loading}
        >
          {loading ? "Loading…" : "Refresh data"}
        </button>
      </header>
      {error && (
        <div className="ops-error" role="alert">
          {error}{" "}
          <button
            type="button"
            onClick={() => setRefresh((value) => value + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {loading && !data && (
        <p role="status" className="ops-empty">
          Loading dashboard…
        </p>
      )}
      {admin && (
        <>
          <div className="ops-context">
            Reporting period · {formatDate(admin.analytics.start)} to{" "}
            {formatDate(admin.analytics.end)}
          </div>
          <div className="ops-metrics">
            <Metric label="Grievances" value={admin.analytics.grievances} />
            <Metric
              label="Distinct incidents"
              value={admin.analytics.incidents}
            />
            <Metric
              label="Overdue"
              value={admin.analytics.overdue}
              tone="alert"
            />
            <Metric
              label="At risk"
              value={admin.analytics.at_risk}
              tone="warning"
            />
            <Metric label="Completed" value={admin.analytics.completed} />
            <Metric
              label="Mean resolution"
              value={
                admin.analytics.mean_resolution_hours === null
                  ? null
                  : `${Math.round(admin.analytics.mean_resolution_hours)} h`
              }
            />
          </div>
          <div className="ops-grid">
            <Section title="Department workload" to="/admin/performance">
              {admin.performance.length ? (
                <div className="ops-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Department</th>
                        <th>Orders</th>
                        <th>Completed</th>
                        <th>Overdue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admin.performance.slice(0, 6).map((row) => (
                        <tr key={row.department_id}>
                          <td>{row.department_name}</td>
                          <td>{row.total}</td>
                          <td>{row.completed}</td>
                          <td>{row.overdue}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty text="No department work orders yet." />
              )}
            </Section>
            <Section
              title={`Human review · ${admin.reviews.total}`}
              to="/admin/reviews"
            >
              {admin.reviews.items.length ? (
                <ul className="ops-list">
                  {admin.reviews.items.map((row, index) => (
                    <li key={row.review_id ?? index}>
                      <div>
                        <strong>{row.routing ?? "Routing review"}</strong>
                        <span>{row.reason ?? "Reason unavailable"}</span>
                      </div>
                      <div>
                        <b className="ops-pill">{row.priority}</b>
                        <small>Due {formatDate(row.due_at)}</small>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty text="No eligible cases awaiting admin review." />
              )}
            </Section>
          </div>
          <nav className="ops-links" aria-label="Admin workflows">
            <Link to="/admin/policies">Policy rules ↗</Link>
            <Link to="/admin/hotspots">Recurring hotspots ↗</Link>
            <Link to="/admin/escalations">Escalation history ↗</Link>
            <Link to="/admin/sla-config">SLA rules ↗</Link>
          </nav>
        </>
      )}
      {technical && (
        <>
          <div className="ops-context">
            Updated {formatDate(technical.health.as_of)} · Delivery{" "}
            {technical.health.delivery_mode} · Demo clock{" "}
            {technical.health.demo_mode ? "enabled" : "disabled"}
          </div>
          <div className="ops-metrics">
            <Metric
              label="Agent calls · 24h"
              value={technical.health.agent_calls}
            />
            <Metric label="Tokens · 24h" value={technical.health.tokens} />
            <Metric
              label="Estimated cost · 24h"
              value={
                technical.health.estimated_cost_usd === null
                  ? null
                  : `$${technical.health.estimated_cost_usd.toFixed(2)}`
              }
            />
            <Metric
              label="Pending jobs"
              value={technical.health.jobs_pending}
              tone="warning"
            />
            <Metric
              label="Failed deliveries · first page"
              value={
                technical.deliveries.items.filter(
                  (row) => row.status === "FAILED",
                ).length
              }
              tone="alert"
            />
          </div>
          <div className="ops-grid">
            <Section
              title={`Scheduled jobs · ${technical.jobs.total}`}
              to="/super-admin/jobs"
            >
              {technical.jobs.items.length ? (
                <ul className="ops-list">
                  {technical.jobs.items.map((row) => (
                    <li key={row.id}>
                      <div>
                        <strong>{row.kind.replaceAll("_", " ")}</strong>
                        <span>Due {formatDate(row.due_at)}</span>
                      </div>
                      <b className="ops-pill" data-state={row.status}>
                        {row.status}
                      </b>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty text="No scheduled jobs." />
              )}
            </Section>
            <Section title="Recent AI executions" to="/super-admin/executions">
              {technical.executions.items.length ? (
                <ul className="ops-list">
                  {technical.executions.items.slice(0, 5).map((row) => (
                    <li key={row.id}>
                      <div>
                        <strong>{row.action.replaceAll("_", " ")}</strong>
                        <span>{formatDate(row.created_at)}</span>
                      </div>
                      <b className="ops-pill" data-state={row.result}>
                        {row.result}
                      </b>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty text="No AI executions recorded." />
              )}
            </Section>
          </div>
          <nav className="ops-links" aria-label="Technical workflows">
            <Link to="/super-admin/notifications">Notification delivery ↗</Link>
            <Link to="/super-admin/observability">Observability ↗</Link>
            <Link to="/super-admin/audit-logs">Technical audit ↗</Link>
            <Link to="/super-admin/demo-clock">Demo clock ↗</Link>
          </nav>
        </>
      )}
    </div>
  );
}
