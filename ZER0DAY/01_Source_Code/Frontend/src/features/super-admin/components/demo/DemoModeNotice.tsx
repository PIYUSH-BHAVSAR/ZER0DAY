export function DemoModeNotice() {
  return (
    <div
      role="note"
      style={{
        padding: "0.75rem",
        background: "#FEF3C7",
        border: "1px solid var(--color-warning)",
        borderRadius: "0.5rem",
        fontSize: "0.875rem",
        marginBottom: "1rem",
      }}
    >
      <strong>Demo clock — hackathon demonstration feature only.</strong> This
      control is disabled in production. Advancing the clock calls the backend
      and may process real SLA evaluations and escalations in a real
      environment. No real server or OS clock is modified.
    </div>
  );
}
