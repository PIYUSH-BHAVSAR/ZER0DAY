interface EmptyStateProps {
  message: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div
      style={{
        padding: "2rem",
        textAlign: "center",
        color: "var(--color-text-secondary)",
      }}
    >
      <span style={{ fontSize: "2rem" }} aria-hidden="true">
        ○
      </span>
      <p style={{ marginTop: "0.5rem", fontSize: "0.875rem" }}>{message}</p>
    </div>
  );
}
