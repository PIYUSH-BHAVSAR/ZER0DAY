import { formatISTDateTime } from "../../../utils/format";

interface SLACountdownProps {
  deadlineAt: string | undefined;
  slaRisk: "AT_RISK" | "OVERDUE" | "ON_TRACK" | undefined;
}

export function SLACountdown({ deadlineAt, slaRisk }: SLACountdownProps) {
  if (slaRisk === "OVERDUE") {
    return (
      <span style={{ color: "var(--color-danger)", fontWeight: 600 }}>
        Overdue
      </span>
    );
  }

  if (slaRisk === "AT_RISK") {
    return (
      <span style={{ color: "var(--color-warning)", fontWeight: 600 }}>
        ⚠ At risk
        {deadlineAt && (
          <span
            style={{
              fontWeight: 400,
              marginLeft: "0.375rem",
              fontSize: "0.8em",
            }}
          >
            {formatISTDateTime(deadlineAt)}
          </span>
        )}
      </span>
    );
  }

  if (deadlineAt) {
    return (
      <span
        style={{ color: "var(--color-text-secondary)", fontSize: "0.875em" }}
      >
        {formatISTDateTime(deadlineAt)}
      </span>
    );
  }

  return (
    <span style={{ color: "var(--color-text-secondary)" }}>No deadline</span>
  );
}
