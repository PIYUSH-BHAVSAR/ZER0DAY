import type { SafeConfiguration } from "../../api/contracts";

function ConfigRow({ label, value }: { label: string; value: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "0.5rem 0",
        borderBottom: "1px solid var(--color-border)",
        fontSize: "0.875rem",
      }}
    >
      <span>{label}</span>
      <span
        style={{
          fontWeight: 600,
          color: value ? "var(--color-success)" : "var(--color-text-secondary)",
        }}
        aria-label={`${label}: ${value ? "configured" : "not configured"}`}
      >
        {value ? "Configured" : "Not configured"}
      </span>
    </div>
  );
}

export function ConfigurationOverview({
  config,
}: {
  config: SafeConfiguration;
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
        Configuration metadata only — no secrets, passwords, API keys or tokens
        are displayed here. Backend authorization protects all sensitive values.
      </p>
      <dl style={{ margin: 0 }}>
        {(
          [
            ["Application environment", config.appEnvironment],
            ["Backend integration mode", config.backendIntegrationMode],
          ] as Array<[string, string]>
        ).map(([label, value]) => (
          <div
            key={label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "0.5rem 0",
              borderBottom: "1px solid var(--color-border)",
              fontSize: "0.875rem",
            }}
          >
            <dt>{label}</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>{value}</dd>
          </div>
        ))}
        <ConfigRow label="Database" value={config.databaseConfigured} />
        <ConfigRow label="LLM provider" value={config.llmProviderConfigured} />
        <ConfigRow
          label="Embedding provider"
          value={config.embeddingProviderConfigured}
        />
        <ConfigRow
          label="Speech-to-text provider"
          value={config.speechProviderConfigured}
        />
        <ConfigRow
          label="Telephony / IVR provider"
          value={config.telephonyProviderConfigured}
        />
        <ConfigRow label="WhatsApp" value={config.whatsappConfigured} />
        <ConfigRow label="Email notifications" value={config.emailConfigured} />
        <ConfigRow
          label="Observability provider"
          value={config.observabilityProviderConfigured}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "0.5rem 0",
            fontSize: "0.875rem",
          }}
        >
          <span>Demo clock</span>
          <span
            style={{
              fontWeight: 600,
              color: config.demoClockEnabled
                ? "var(--color-warning)"
                : "var(--color-text-secondary)",
            }}
          >
            {config.demoClockEnabled
              ? "Enabled (demo/hackathon only)"
              : "Disabled"}
          </span>
        </div>
      </dl>
    </div>
  );
}
