import type {
  EvidenceMetadata as EvidenceMetadataType,
  EvidenceStage,
} from "../../api/contracts";
import { EvidenceMetadataPanel } from "./EvidenceMetadata";

interface EvidencePreviewProps {
  objectUrl: string;
  stage: EvidenceStage;
  metadata: EvidenceMetadataType;
  missingMetadata: string[];
  submitting: boolean;
  onRetake: () => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export function EvidencePreview({
  objectUrl,
  stage,
  metadata,
  missingMetadata,
  submitting,
  onRetake,
  onCancel,
  onSubmit,
}: EvidencePreviewProps) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Review the captured evidence before submitting. Explicit confirmation is
        required. No image bytes or exact GPS are stored in the browser.
      </p>
      <p
        style={{
          margin: "0 0 0.5rem",
          fontWeight: 600,
          fontSize: "0.875rem",
        }}
      >
        Stage: {stage}
      </p>
      <div
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: "0.5rem",
          overflow: "hidden",
          marginBottom: "0.75rem",
          maxWidth: "24rem",
        }}
      >
        <img
          src={objectUrl}
          alt={`${stage} evidence preview`}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </div>
      {missingMetadata.length > 0 && (
        <p
          role="note"
          style={{
            margin: "0 0 0.75rem",
            padding: "0.5rem 0.75rem",
            background: "#FEF3C7",
            border: "1px solid var(--color-warning)",
            borderRadius: "0.375rem",
            fontSize: "0.8125rem",
          }}
        >
          Missing metadata: {missingMetadata.join(", ")}. The backend accepts
          evidence with missing metadata for human review — do not fabricate
          missing values.
        </p>
      )}
      <div style={{ marginBottom: "1rem" }}>
        <EvidenceMetadataPanel metadata={metadata} />
      </div>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={onRetake}
          disabled={submitting}
          style={{
            padding: "0.5rem 0.875rem",
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            background: "transparent",
            cursor: "pointer",
          }}
        >
          Retake
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          style={{
            padding: "0.5rem 0.875rem",
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            background: "transparent",
            cursor: "pointer",
          }}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={onSubmit}
          style={{
            padding: "0.5rem 0.875rem",
            border: "none",
            borderRadius: "0.375rem",
            background: "var(--color-primary)",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {submitting ? "Submitting…" : "Submit evidence"}
        </button>
      </div>
    </div>
  );
}
