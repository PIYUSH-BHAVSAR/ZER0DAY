import type { AgentTrace } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

export function AgentTraceDetail({
  trace,
}: {
  trace: AgentTrace | null | undefined;
}) {
  if (!trace) {
    return (
      <EmptyState message="Select an execution row to view its trace stages." />
    );
  }
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Only stages reported by the backend are shown. No raw prompts, private
        chain-of-thought, credentials or unredacted citizen content are exposed.
        Proposed actions are distinct from executed actions.
      </p>
      <dl
        style={{
          margin: 0,
          display: "grid",
          gridTemplateColumns: "auto 1fr",
          gap: "0.5rem",
          fontSize: "0.875rem",
          marginBottom: "1rem",
        }}
      >
        <dt style={{ fontWeight: 600 }}>Trace ID:</dt>
        <dd style={{ margin: 0 }}>{trace.traceId}</dd>
        <dt style={{ fontWeight: 600 }}>Agent:</dt>
        <dd style={{ margin: 0 }}>{trace.agentName}</dd>
        {trace.externalTraceUrl ? (
          <>
            <dt style={{ fontWeight: 600 }}>External trace:</dt>
            <dd style={{ margin: 0 }}>
              <a
                href={trace.externalTraceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {trace.externalTraceUrl}
              </a>
            </dd>
          </>
        ) : (
          <>
            <dt style={{ fontWeight: 600 }}>External trace:</dt>
            <dd style={{ margin: 0, color: "var(--color-text-secondary)" }}>
              Not configured
            </dd>
          </>
        )}
      </dl>
      <ol
        style={{
          margin: 0,
          paddingLeft: "1.25rem",
          display: "grid",
          gap: "0.75rem",
        }}
      >
        {trace.stages.map((stage, idx) => (
          <li key={`${stage.stage}-${idx}`} style={{ fontSize: "0.875rem" }}>
            <span style={{ fontWeight: 600 }}>{stage.stage}</span>
            {stage.actorType && (
              <span
                style={{
                  marginLeft: "0.5rem",
                  fontSize: "0.75rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                [{stage.actorType === "AI_SYSTEM" ? "AI_SYSTEM" : "HUMAN"}]
              </span>
            )}
            {stage.durationMs !== undefined && (
              <span
                style={{
                  marginLeft: "0.5rem",
                  fontSize: "0.75rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {stage.durationMs} ms
              </span>
            )}
            {stage.outcome && (
              <p
                style={{
                  margin: "0.125rem 0 0",
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {stage.outcome}
                {stage.note ? ` — ${stage.note}` : ""}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
