export function DemoModeBanner() {
  const isReal = import.meta.env.VITE_DASHBOARD_API_MODE === "real";
  if (isReal) return null;

  return (
    <div
      role="status"
      aria-label="Demo mode active"
      style={{
        background: "#FEF3C7",
        borderBottom: "1px solid #FDE68A",
        padding: "0.5rem 1rem",
        fontSize: "0.8125rem",
        color: "#92400E",
        fontWeight: 500,
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
      }}
    >
      <span aria-hidden="true">⚠</span>
      Using synthetic demonstration data — not real government information.
    </div>
  );
}
