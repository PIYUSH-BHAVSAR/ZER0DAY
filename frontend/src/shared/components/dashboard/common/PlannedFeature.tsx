interface PlannedFeatureProps {
  title: string;
  phase?: string;
}

export function PlannedFeature({ title, phase }: PlannedFeatureProps) {
  const phaseLabel = phase ?? "a later phase";
  return (
    <div
      style={{
        padding: "2rem",
        background: "#F8FAFC",
        border: "1px dashed var(--color-border)",
        borderRadius: "0.5rem",
        textAlign: "center",
        color: "var(--color-text-secondary)",
      }}
    >
      <p
        style={{
          fontWeight: 600,
          fontSize: "1rem",
          color: "var(--color-text-primary)",
        }}
      >
        {title}
      </p>
      <p style={{ marginTop: "0.5rem", fontSize: "0.875rem" }}>
        {title} — Planned for {phaseLabel}. This feature is not yet implemented.
      </p>
    </div>
  );
}
