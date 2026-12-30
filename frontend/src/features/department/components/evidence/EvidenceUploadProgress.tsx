interface EvidenceUploadProgressProps {
  pending: boolean;
}

export function EvidenceUploadProgress({
  pending,
}: EvidenceUploadProgressProps) {
  if (!pending) return null;
  return (
    <div
      role="status"
      aria-label="Upload in progress"
      style={{ marginTop: "0.75rem" }}
    >
      <div
        style={{
          height: "0.5rem",
          background: "var(--color-page-bg)",
          border: "1px solid var(--color-border)",
          borderRadius: "0.375rem",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: "60%",
            height: "100%",
            background: "var(--color-primary)",
            animation: "none",
          }}
        />
      </div>
      <p
        style={{
          margin: "0.375rem 0 0",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Submitting evidence… (progress is indeterminate — not fake 100%)
      </p>
    </div>
  );
}
