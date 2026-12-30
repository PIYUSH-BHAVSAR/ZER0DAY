interface ErrorStateProps {
  message: string;
  correlationId?: string;
  onRetry?: () => void;
}

export function ErrorState({
  message,
  correlationId,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      style={{
        padding: "1.5rem",
        background: "#FEF2F2",
        border: "1px solid #FECACA",
        borderRadius: "0.5rem",
        color: "var(--color-danger)",
      }}
    >
      <p style={{ fontWeight: 600, marginBottom: "0.25rem" }}>Error</p>
      <p style={{ fontSize: "0.875rem" }}>{message}</p>
      {correlationId && (
        <p
          style={{
            marginTop: "0.5rem",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Reference: {correlationId}
        </p>
      )}
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            marginTop: "0.75rem",
            padding: "0.375rem 0.75rem",
            background: "var(--color-danger)",
            color: "#fff",
            border: "none",
            borderRadius: "0.375rem",
            cursor: "pointer",
            fontSize: "0.875rem",
          }}
        >
          Retry
        </button>
      )}
    </div>
  );
}
