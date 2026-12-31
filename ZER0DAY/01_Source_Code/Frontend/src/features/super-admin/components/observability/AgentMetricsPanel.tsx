import type { AgentMetrics } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function AgentMetricsPanel({ agents }: { agents: AgentMetrics[] }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(16rem, 1fr))",
        gap: "1rem",
      }}
    >
      {agents.map((agent) => {
        const successRate =
          agent.invocations > 0
            ? Math.round((agent.successful / agent.invocations) * 100)
            : 0;
        return (
          <div
            key={agent.agentName}
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              padding: "1rem",
            }}
          >
            <p style={{ margin: 0, fontWeight: 700, fontSize: "0.9375rem" }}>
              {agent.agentName}
            </p>
            {agent.purpose && (
              <p
                style={{
                  margin: "0.25rem 0 0.5rem",
                  fontSize: "0.75rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {agent.purpose}
              </p>
            )}
            <dl
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0.25rem",
                fontSize: "0.8125rem",
                margin: 0,
              }}
            >
              {(
                [
                  ["Invocations", agent.invocations.toString()],
                  ["Successful", agent.successful.toString()],
                  ["Failed", agent.failed.toString()],
                  ["Success rate", `${successRate}%`],
                  [
                    "Avg latency",
                    agent.avgLatencyMs !== undefined
                      ? `${agent.avgLatencyMs} ms`
                      : "Unknown",
                  ],
                  [
                    "P95 latency",
                    agent.p95LatencyMs !== undefined
                      ? `${agent.p95LatencyMs} ms`
                      : "Unknown",
                  ],
                  [
                    "Input tokens",
                    agent.inputTokens !== undefined
                      ? agent.inputTokens.toLocaleString()
                      : "Unknown",
                  ],
                  [
                    "Output tokens",
                    agent.outputTokens !== undefined
                      ? agent.outputTokens.toLocaleString()
                      : "Unknown",
                  ],
                  [
                    "Reported cost",
                    agent.totalCostReported !== undefined
                      ? agent.totalCostReported.toString()
                      : "Unknown",
                  ],
                  [
                    "Human reviews",
                    agent.humanReviewReferrals !== undefined
                      ? agent.humanReviewReferrals.toString()
                      : "Unknown",
                  ],
                  ["Model/provider", agent.modelOrProvider ?? "Unknown"],
                  [
                    "Last executed",
                    agent.lastExecutedAt
                      ? formatISTDateTime(agent.lastExecutedAt)
                      : "Unknown",
                  ],
                ] as Array<[string, string]>
              ).map(([label, value]) => (
                <React.Fragment key={label}>
                  <dt style={{ color: "var(--color-text-secondary)" }}>
                    {label}:
                  </dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>{value}</dd>
                </React.Fragment>
              ))}
            </dl>
          </div>
        );
      })}
    </div>
  );
}

import React from "react";
