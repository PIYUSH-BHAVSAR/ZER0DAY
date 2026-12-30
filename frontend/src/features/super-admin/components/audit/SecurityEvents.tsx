import type { SecurityEvent } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";
import { formatISTDateTime } from "../../../../shared/utils/format";

const SEVERITY_STYLES: Record<string, { color: string }> = {
  INFO: { color: "var(--color-info)" },
  WARNING: { color: "var(--color-warning)" },
  HIGH: { color: "var(--color-danger)" },
};

const TYPE_LABELS: Record<string, string> = {
  PROMPT_INJECTION_BLOCKED: "Prompt injection blocked",
  UNAUTHORIZED_ACCESS: "Unauthorized access attempt",
  FORBIDDEN_TRANSITION: "Forbidden state transition",
  INVALID_POLICY_UPLOAD: "Invalid policy upload",
  SENSITIVE_ACCESS_RESTRICTION: "Sensitive access restriction",
  TRANSFER_LOOP_REJECTION: "Transfer-loop rejection",
  SUSPICIOUS_EVIDENCE: "Suspicious evidence signal (advisory)",
  DUPLICATE_TRIGGER_PREVENTED: "Duplicate escalation trigger prevented",
  RATE_LIMIT_VIOLATION: "Rate-limit violation",
};

export function SecurityEvents({ events }: { events: SecurityEvent[] }) {
  if (events.length === 0) {
    return <EmptyState message="No security events recorded." />;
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
        Events are sanitized — no raw malicious payloads, credentials or private
        citizen data are shown. Suspicious evidence signals are advisory and not
        confirmed fraud.
      </p>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "grid",
          gap: "0.75rem",
        }}
      >
        {events.map((event) => {
          const severityStyle = SEVERITY_STYLES[event.severity] ?? {};
          return (
            <li
              key={event.eventRef}
              style={{
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "0.75rem",
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  display: "flex",
                  gap: "0.75rem",
                  flexWrap: "wrap",
                }}
              >
                <span>{TYPE_LABELS[event.eventType] ?? event.eventType}</span>
                <span
                  style={{ color: severityStyle.color, fontSize: "0.75rem" }}
                >
                  {event.severity}
                </span>
              </p>
              <p
                style={{
                  margin: "0.25rem 0 0",
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {formatISTDateTime(event.timestamp)} ·{" "}
                {event.affectedService ?? "Unknown service"}
              </p>
              <p style={{ margin: "0.25rem 0 0", fontSize: "0.875rem" }}>
                {event.sanitizedDescription}
              </p>
              {event.backendResponse && (
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.8125rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  Response: {event.backendResponse}
                </p>
              )}
              {event.requiresReview && (
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: "var(--color-warning)",
                  }}
                >
                  Requires review
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
