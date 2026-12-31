import type { EvidenceLocation } from "../../api/contracts";

interface LocationCaptureProps {
  location: EvidenceLocation | null;
  requesting: boolean;
  error: string | null;
  onRequest: () => void;
  onClear: () => void;
}

export function LocationCapture({
  location,
  requesting,
  error,
  onRequest,
  onClear,
}: LocationCaptureProps) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.5rem",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Location is captured only after you request it. Your GPS coordinates
        remain private and are visible only to authorized staff. Denying
        permission never prevents evidence submission — the backend accepts
        alternative evidence for review.
      </p>
      {!location && (
        <button
          type="button"
          onClick={onRequest}
          disabled={requesting}
          style={{
            padding: "0.375rem 0.75rem",
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            background: "transparent",
            cursor: "pointer",
            fontSize: "0.875rem",
          }}
        >
          {requesting ? "Requesting location…" : "Request location consent"}
        </button>
      )}
      {error && (
        <p
          role="alert"
          style={{
            margin: "0.5rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-warning)",
          }}
        >
          {error}
        </p>
      )}
      {location &&
        !location.permissionDenied &&
        location.latitude !== undefined && (
          <div style={{ marginTop: "0.5rem" }}>
            <p style={{ margin: 0, fontSize: "0.875rem" }}>
              Latitude: {location.latitude.toFixed(5)}, Longitude:{" "}
              {location.longitude?.toFixed(5)}, Accuracy: ±
              {location.accuracyMeters}m
              {location.source === "SYNTHETIC_MOCK" && (
                <span
                  style={{
                    marginLeft: "0.5rem",
                    fontSize: "0.75rem",
                    color: "var(--color-warning)",
                    fontWeight: 600,
                  }}
                >
                  [Synthetic mock coordinates — not a real device reading]
                </span>
              )}
            </p>
            <button
              type="button"
              onClick={onClear}
              style={{
                marginTop: "0.375rem",
                padding: "0.25rem 0.5rem",
                fontSize: "0.75rem",
                border: "1px solid var(--color-border)",
                background: "transparent",
                borderRadius: "0.375rem",
                cursor: "pointer",
              }}
            >
              Remove location
            </button>
          </div>
        )}
      {location?.permissionDenied && (
        <p
          style={{
            margin: "0.5rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Location permission denied — no coordinates were recorded.
        </p>
      )}
    </div>
  );
}
