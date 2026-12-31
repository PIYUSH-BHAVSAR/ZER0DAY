import type { CommunicationServiceUsage } from "../../api/contracts";

function yn(value: number | undefined): string {
  if (value === undefined) return "Unknown";
  return value.toLocaleString();
}

const SERVICE_LABELS: Record<string, string> = {
  STT: "Speech-to-Text",
  TTS: "Text-to-Speech",
  IVR: "IVR / Telephony",
  WHATSAPP: "WhatsApp",
  EMAIL: "Email",
  SMS: "SMS",
};

export function CommunicationUsage({
  usage,
}: {
  usage: CommunicationServiceUsage[];
}) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Provider acceptance is not guaranteed delivery. Only metrics reported by
        the backend are displayed. Arjan owns the citizen communication
        adapters.
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(16rem, 1fr))",
          gap: "1rem",
        }}
      >
        {usage.map((service) => (
          <div
            key={service.service}
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              padding: "1rem",
            }}
          >
            <p style={{ margin: 0, fontWeight: 700, fontSize: "0.875rem" }}>
              {SERVICE_LABELS[service.service] ?? service.service}
            </p>
            <p
              style={{
                margin: "0.25rem 0 0.5rem",
                fontSize: "0.75rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Provider status: {service.providerStatus}
            </p>
            {service.note && (
              <p
                style={{
                  margin: "0 0 0.5rem",
                  fontSize: "0.75rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {service.note}
              </p>
            )}
            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: "none",
                fontSize: "0.8125rem",
              }}
            >
              {service.requestCount !== undefined && (
                <li>Requests: {yn(service.requestCount)}</li>
              )}
              {service.successCount !== undefined && (
                <li>Successful: {yn(service.successCount)}</li>
              )}
              {service.failureCount !== undefined && (
                <li>Failed: {yn(service.failureCount)}</li>
              )}
              {service.processedAudioSeconds !== undefined && (
                <li>
                  Audio processed: {yn(service.processedAudioSeconds)} sec
                </li>
              )}
              {service.callCount !== undefined && (
                <li>Calls: {yn(service.callCount)}</li>
              )}
              {service.inboundMessages !== undefined && (
                <li>Inbound: {yn(service.inboundMessages)}</li>
              )}
              {service.outboundMessages !== undefined && (
                <li>Outbound: {yn(service.outboundMessages)}</li>
              )}
              {service.deliveredMessages !== undefined && (
                <li>Delivered: {yn(service.deliveredMessages)}</li>
              )}
              <li>
                Reported cost:{" "}
                {service.reportedCost === undefined
                  ? "Unknown"
                  : `${service.reportedCost} ${service.reportedCostCurrency ?? "?"}`}
              </li>
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
