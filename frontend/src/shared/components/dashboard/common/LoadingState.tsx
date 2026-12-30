export function LoadingState() {
  return (
    <div
      role="status"
      aria-label="Loading"
      style={{
        padding: "2rem",
        textAlign: "center",
        color: "var(--color-text-secondary)",
      }}
    >
      <div
        style={{
          display: "inline-block",
          width: "2rem",
          height: "2rem",
          border: "3px solid var(--color-border)",
          borderTopColor: "var(--color-primary)",
          borderRadius: "50%",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <p style={{ marginTop: "0.75rem", fontSize: "0.875rem" }}>Loading…</p>
    </div>
  );
}
