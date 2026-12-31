import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { json } from "../../../shared/api/client";
import "./public-notices.css";

type Issue = {
  area: string;
  category: string;
  department: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  elapsed_days: number;
};
type Page = { items: Issue[]; total: number; page_size: number };
type Stats = {
  visible_issues: number;
  resolved_issues: number;
  as_of: string;
  synthetic: boolean;
};
const labels = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
};
const progress = {
  OPEN: "Request remains open.",
  IN_PROGRESS: "Assigned, in progress, or awaiting citizen confirmation.",
  RESOLVED: "Recorded as closed by the grievance system.",
};

export function PublicNoticeBoard() {
  const [rows, setRows] = useState<Issue[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState("ALL");
  const [query, setQuery] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    async function load() {
      const [first, summary] = await Promise.all([
        json<Page>("/public/grievances?page=1&page_size=100"),
        json<Stats>("/public/stats"),
      ]);
      const all = [...first.items];
      const size = first.page_size || 100;
      for (let page = 2; (page - 1) * size < first.total; page++) {
        if (!active) return;
        const next = await json<Page>(
          `/public/grievances?page=${page}&page_size=100`,
        );
        all.push(...next.items);
      }
      if (active) {
        setRows(all);
        setStats(summary);
      }
    }
    load()
      .catch(() => {
        if (active)
          setError(
            "The public notice board could not be refreshed. Please try again.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  const visible = rows.filter(
    (row) =>
      (status === "ALL" || row.status === status) &&
      `${row.area} ${row.category} ${row.department}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <main className="public-notices">
      <div className="notice-heading">
        <div>
          <span className="notice-kicker">PUBLIC ACCOUNTABILITY</span>
          <h1>Your city. Every update in view.</h1>
          <p>
            Follow public requests, responsible departments and recorded
            resolution progress.
          </p>
        </div>
        <Link to="/citizen">Report an issue ↗</Link>
      </div>
      <div className="notice-metrics">
        <div>
          <span>Visible requests</span>
          <strong>{stats?.visible_issues ?? "—"}</strong>
        </div>
        <div>
          <span>Not yet resolved</span>
          <strong>
            {stats ? stats.visible_issues - stats.resolved_issues : "—"}
          </strong>
        </div>
        <div>
          <span>Resolved requests</span>
          <strong>{stats?.resolved_issues ?? "—"}</strong>
        </div>
      </div>
      <div className="notice-disclosure">
        <strong>Public information, with privacy preserved.</strong>
        <p>
          Notices group requests with the same area, category, department and
          status. Sensitive cases and groups with fewer than three requests are
          excluded. Counts cover visible requests only.
        </p>
        {stats && (
          <small>
            {stats.synthetic ? "Synthetic demonstration data · " : ""}Updated{" "}
            {new Date(stats.as_of).toLocaleString()}
          </small>
        )}
      </div>
      <section className="notice-board" aria-labelledby="notice-title">
        <div className="notice-toolbar">
          <h2 id="notice-title">City notice board</h2>
          <button
            onClick={() => setRevision((value) => value + 1)}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh updates"}
          </button>
        </div>
        <div className="notice-filters">
          <label>
            Search notices
            <input
              type="search"
              placeholder="Area, category or department"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label>
            Request status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="ALL">All statuses</option>
              {Object.entries(labels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {error && (
          <p role="alert" className="notice-error">
            {error}
          </p>
        )}
        {loading && !stats ? (
          <p role="status">Loading public updates…</p>
        ) : (
          <>
            <p className="notice-count">
              {visible.length} grouped notices{loading ? " · Refreshing" : ""}
            </p>
            <div className="notice-grid">
              {visible.map((row) => (
                <article
                  key={`${row.area}-${row.category}-${row.department}-${row.status}`}
                  className="notice-card"
                >
                  <div className="notice-card-top">
                    <span>{row.area}</span>
                    <b data-status={row.status}>{labels[row.status]}</b>
                  </div>
                  <h3>{row.category}</h3>
                  <p className="notice-department">
                    Responsible department
                    <br />
                    <strong>{row.department}</strong>
                  </p>
                  <div className="notice-progress">
                    <span>Recorded progress</span>
                    <p>{progress[row.status]}</p>
                  </div>
                  <small>
                    Median time since submission: {row.elapsed_days} days
                  </small>
                </article>
              ))}
            </div>
            {!visible.length && !error && (
              <div className="notice-empty">
                <h3>
                  {rows.length
                    ? "No matching notices"
                    : "No public notices available yet"}
                </h3>
                <p>
                  {rows.length
                    ? "Try another area or status."
                    : "Eligible grouped requests will appear here. A blank board does not mean the city has no requests."}
                </p>
              </div>
            )}
          </>
        )}
        <p className="notice-footnote">
          Detailed action notes and individual request timelines are not
          currently published. Status updates above come from the public
          grievance records.
        </p>
      </section>
    </main>
  );
}
