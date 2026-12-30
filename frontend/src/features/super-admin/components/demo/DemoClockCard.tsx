import type { DemoClockState } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

interface DemoClockCardProps {
  state: DemoClockState;
  onAdvance1Day: () => void;
  onAdvance3Days: () => void;
}

export function DemoClockCard({
  state,
  onAdvance1Day,
  onAdvance3Days,
}: DemoClockCardProps) {
  return (
    <div>
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
          gap: "1rem",
          margin: "0 0 1.25rem",
        }}
      >
        {(
          [
            [
              "Demo mode",
              state.demoEnabled ? "Enabled (hackathon only)" : "Disabled",
            ],
            ["Effective system time", formatISTDateTime(state.effectiveNow)],
            [
              "Real server time",
              state.realServerTime
                ? formatISTDateTime(state.realServerTime)
                : "Unknown",
            ],
            ["Simulated offset", `${state.offsetSeconds} seconds`],
            [
              "Last advanced",
              state.lastAdvancedAt
                ? formatISTDateTime(state.lastAdvancedAt)
                : "Not advanced yet",
            ],
            ["Last actor", state.lastActor ?? "—"],
            [
              "Last escalation count",
              state.lastEscalationCount !== undefined
                ? String(state.lastEscalationCount)
                : "—",
            ],
          ] as Array<[string, string]>
        ).map(([label, value]) => (
          <div key={label}>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
              }}
            >
              {label}
            </dt>
            <dd style={{ margin: "0.25rem 0 0" }}>{value}</dd>
          </div>
        ))}
      </dl>
      {state.demoEnabled ? (
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={onAdvance1Day}
            style={{
              padding: "0.5rem 0.875rem",
              border: "none",
              borderRadius: "0.375rem",
              background: "var(--color-primary)",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Advance +1 day
          </button>
          <button
            type="button"
            onClick={onAdvance3Days}
            style={{
              padding: "0.5rem 0.875rem",
              border: "1px solid var(--color-primary)",
              color: "var(--color-primary)",
              background: "transparent",
              borderRadius: "0.375rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Advance +3 days
          </button>
        </div>
      ) : (
        <p
          style={{
            padding: "0.75rem",
            background: "#F1F5F9",
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Demo clock controls are disabled. Enable demo mode in the backend
          configuration to use the simulated clock.
        </p>
      )}
    </div>
  );
}
