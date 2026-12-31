import { formatISTDateTime } from "../../../utils/format";

export interface TimelineEvent {
  id: string;
  title: string;
  actor: string;
  timestamp: string;
  description?: string;
  status?: string;
}

interface EventTimelineProps {
  events: TimelineEvent[];
}

export function EventTimeline({ events }: EventTimelineProps) {
  if (events.length === 0) {
    return (
      <p style={{ color: "var(--color-text-secondary)", fontSize: "0.875rem" }}>
        No events recorded.
      </p>
    );
  }

  return (
    <ol
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
      }}
    >
      {events.map((event, index) => (
        <li
          key={event.id}
          style={{
            display: "flex",
            gap: "0.75rem",
            position: "relative",
          }}
        >
          {/* Timeline dot */}
          <div
            aria-hidden="true"
            style={{
              flexShrink: 0,
              width: "0.75rem",
              height: "0.75rem",
              borderRadius: "50%",
              background: "var(--color-primary)",
              marginTop: "0.3rem",
              position: "relative",
              zIndex: 1,
            }}
          />
          {/* Connecting line */}
          {index < events.length - 1 && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "0.34rem",
                top: "1.1rem",
                bottom: "-1rem",
                width: "2px",
                background: "var(--color-border)",
              }}
            />
          )}
          <div>
            <p
              style={{
                margin: 0,
                fontWeight: 600,
                fontSize: "0.875rem",
                color: "var(--color-text-primary)",
              }}
            >
              {event.title}
            </p>
            <p
              style={{
                margin: "0.125rem 0 0",
                fontSize: "0.75rem",
                color: "var(--color-text-secondary)",
              }}
            >
              {event.actor} · {formatISTDateTime(event.timestamp)}
            </p>
            {event.description && (
              <p
                style={{
                  margin: "0.25rem 0 0",
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {event.description}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
