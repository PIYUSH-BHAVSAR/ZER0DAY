import type { TokenUsageRecord } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

export function TokenUsageChart({ records }: { records: TokenUsageRecord[] }) {
  if (records.length === 0) {
    return (
      <EmptyState message="No token usage records available for the selected range." />
    );
  }

  const totalInput = records.reduce((sum, r) => sum + r.inputTokens, 0);
  const totalOutput = records.reduce((sum, r) => sum + r.outputTokens, 0);
  const maxBar = Math.max(1, totalInput + totalOutput);

  const byAgent = new Map<string, { input: number; output: number }>();
  for (const r of records) {
    const key = r.agentName ?? "Unknown";
    const existing = byAgent.get(key) ?? { input: 0, output: 0 };
    byAgent.set(key, {
      input: existing.input + r.inputTokens,
      output: existing.output + r.outputTokens,
    });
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
        Token counts come from the backend. The frontend never infers token
        counts from string length. Different providers may account tokens
        differently.
      </p>
      <div
        role="img"
        aria-label="Token usage bar chart"
        style={{ marginBottom: "1rem" }}
      >
        <div
          style={{
            display: "flex",
            height: "1rem",
            borderRadius: "0.5rem",
            overflow: "hidden",
            border: "1px solid var(--color-border)",
            marginBottom: "0.25rem",
          }}
        >
          <div
            style={{
              width: `${(totalInput / maxBar) * 100}%`,
              background: "var(--color-info)",
              height: "100%",
            }}
          />
          <div
            style={{
              width: `${(totalOutput / maxBar) * 100}%`,
              background: "var(--color-primary)",
              height: "100%",
            }}
          />
        </div>
        <p
          style={{
            margin: 0,
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Input: {totalInput.toLocaleString()} tokens (blue) · Output:{" "}
          {totalOutput.toLocaleString()} tokens (dark)
        </p>
      </div>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "0.875rem",
        }}
      >
        <caption
          style={{
            textAlign: "left",
            fontWeight: 600,
            marginBottom: "0.5rem",
            captionSide: "top",
          }}
        >
          Usage by agent (table alternative)
        </caption>
        <thead>
          <tr style={{ borderBottom: "2px solid var(--color-border)" }}>
            <th
              scope="col"
              style={{ textAlign: "left", padding: "0.375rem 0.5rem" }}
            >
              Agent
            </th>
            <th
              scope="col"
              style={{ textAlign: "right", padding: "0.375rem 0.5rem" }}
            >
              Input tokens
            </th>
            <th
              scope="col"
              style={{ textAlign: "right", padding: "0.375rem 0.5rem" }}
            >
              Output tokens
            </th>
            <th
              scope="col"
              style={{ textAlign: "right", padding: "0.375rem 0.5rem" }}
            >
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {[...byAgent.entries()].map(([agent, counts]) => (
            <tr
              key={agent}
              style={{ borderBottom: "1px solid var(--color-border)" }}
            >
              <td style={{ padding: "0.375rem 0.5rem" }}>{agent}</td>
              <td style={{ textAlign: "right", padding: "0.375rem 0.5rem" }}>
                {counts.input.toLocaleString()}
              </td>
              <td style={{ textAlign: "right", padding: "0.375rem 0.5rem" }}>
                {counts.output.toLocaleString()}
              </td>
              <td style={{ textAlign: "right", padding: "0.375rem 0.5rem" }}>
                {(counts.input + counts.output).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
