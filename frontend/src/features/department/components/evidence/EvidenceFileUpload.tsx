import React from "react";
import {
  PROVISIONAL_IMAGE_TYPES,
  PROVISIONAL_MAX_FILE_KB,
  validateEvidenceFile,
} from "../../utils/evidenceValidation";

export interface SelectedEvidenceFile {
  name: string;
  sizeKb: number;
  type: string;
  objectUrl: string;
  fileSelectedAt: string;
}

interface EvidenceFileUploadProps {
  selected: SelectedEvidenceFile | null;
  errors: string[];
  onSelect: (file: SelectedEvidenceFile) => void;
  onRemove: () => void;
}

export function EvidenceFileUpload({
  selected,
  errors,
  onSelect,
  onRemove,
}: EvidenceFileUploadProps) {
  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const validation = validateEvidenceFile({
      name: file.name,
      sizeKb,
      type: file.type,
    });
    if (!validation.valid) {
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    onSelect({
      name: file.name,
      sizeKb,
      type: file.type,
      objectUrl,
      fileSelectedAt: new Date().toISOString(),
    });
    event.target.value = "";
  }

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.5rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Provisional demonstration limits: JPEG, PNG and WebP up to 10 MB.
        Client-side checks are for usability only — the backend independently
        validates uploaded bytes. Original capture time for uploaded files stays
        Unknown unless reliably supplied by the backend.
      </p>
      <label
        htmlFor="evidence-file-input"
        style={{
          display: "inline-block",
          padding: "0.375rem 0.75rem",
          border: "1px solid var(--color-border)",
          borderRadius: "0.375rem",
          cursor: "pointer",
          fontSize: "0.875rem",
        }}
      >
        {selected ? "Replace file" : "Select image"}
        <input
          id="evidence-file-input"
          type="file"
          accept={PROVISIONAL_IMAGE_TYPES.join(",")}
          aria-label="Select evidence image"
          style={{ display: "none" }}
          onChange={handleChange}
        />
      </label>
      {errors.map((error) => (
        <p
          key={error}
          role="alert"
          style={{
            margin: "0.5rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-danger)",
          }}
        >
          {error}
        </p>
      ))}
      {selected && (
        <div style={{ marginTop: "0.75rem" }}>
          <img
            src={selected.objectUrl}
            alt="Selected evidence preview"
            style={{
              maxWidth: "16rem",
              maxHeight: "16rem",
              objectFit: "contain",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
              display: "block",
              marginBottom: "0.5rem",
            }}
          />
          <p style={{ margin: 0, fontSize: "0.8125rem" }}>
            {selected.name} · {selected.sizeKb} KB ·{" "}
            {selected.type || "unknown type"}
          </p>
          <p
            style={{
              margin: "0.25rem 0 0",
              fontSize: "0.8125rem",
              color: "var(--color-text-secondary)",
            }}
          >
            Original capture time: Unknown — file selection time is not a
            verified capture time.
          </p>
          <p
            style={{
              margin: "0.25rem 0 0",
              fontSize: "0.75rem",
              color: "var(--color-text-secondary)",
            }}
          >
            Max allowed: {PROVISIONAL_MAX_FILE_KB} KB (provisional demonstration
            limit).
          </p>
          <button
            type="button"
            onClick={onRemove}
            style={{
              marginTop: "0.5rem",
              padding: "0.25rem 0.5rem",
              fontSize: "0.75rem",
              border: "1px solid var(--color-border)",
              background: "transparent",
              borderRadius: "0.375rem",
              cursor: "pointer",
            }}
          >
            Remove image
          </button>
        </div>
      )}
    </div>
  );
}
