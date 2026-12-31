import React from "react";
import type { PolicyValidationRequest } from "../../api/contracts";

interface PolicyUploadProps {
  onValidate: (request: PolicyValidationRequest) => void;
  pending: boolean;
}

type PayloadKind = PolicyValidationRequest["payloadKind"];

const PAYLOAD_OPTIONS: { value: PayloadKind; label: string }[] = [
  {
    value: "valid-v2",
    label: "Synthetic valid V2 update (demonstration payload)",
  },
  { value: "invalid-schema", label: "Synthetic invalid-schema update" },
  {
    value: "unknown-department",
    label: "Synthetic update referencing an unknown department",
  },
];

export function PolicyUpload({ onValidate, pending }: PolicyUploadProps) {
  const [fileName, setFileName] = React.useState("");
  const [payloadKind, setPayloadKind] = React.useState<PayloadKind>("valid-v2");
  const [fileMeta, setFileMeta] = React.useState<{
    sizeKb: number;
    type: string;
  } | null>(null);

  function selectFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setFileMeta({
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      type: file.type || "unknown",
    });
  }

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        The backend owns parsing, validation and interpretation of uploaded
        policy files. The frontend records file metadata only and never executes
        file content. Uploading never activates a policy — validation and
        application are separate, explicit steps.
      </p>
      <label
        htmlFor="policy-file"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          marginBottom: "0.25rem",
        }}
      >
        Select policy update file
      </label>
      <input
        id="policy-file"
        type="file"
        aria-label="Select policy update file"
        onChange={selectFile}
        style={{ marginBottom: "0.75rem", display: "block" }}
      />
      {fileName && fileMeta && (
        <p style={{ margin: "0 0 0.75rem", fontSize: "0.875rem" }}>
          Selected file: <strong>{fileName}</strong> — {fileMeta.sizeKb} KB,{" "}
          type {fileMeta.type}. Status: staged for validation only.
        </p>
      )}
      {fileName && (
        <button
          type="button"
          onClick={() => {
            setFileName("");
            setFileMeta(null);
          }}
          style={{
            marginBottom: "0.75rem",
            padding: "0.375rem 0.75rem",
            border: "1px solid var(--color-border)",
            background: "transparent",
            borderRadius: "0.375rem",
            cursor: "pointer",
            fontSize: "0.8125rem",
          }}
        >
          Remove selected file
        </button>
      )}
      <label
        htmlFor="policy-payload-kind"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          marginBottom: "0.25rem",
        }}
      >
        Demonstration payload kind (mock importer discriminator)
      </label>
      <select
        id="policy-payload-kind"
        value={payloadKind}
        onChange={(e) => setPayloadKind(e.target.value as PayloadKind)}
        style={{
          marginBottom: "0.75rem",
          padding: "0.375rem 0.5rem",
          border: "1px solid var(--color-border)",
          borderRadius: "0.375rem",
          display: "block",
        }}
      >
        {PAYLOAD_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={!fileName || pending}
        onClick={() =>
          onValidate({
            fileName,
            fileSizeKb: fileMeta?.sizeKb ?? 0,
            fileType: fileMeta?.type ?? "unknown",
            payloadKind,
          })
        }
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
        {pending ? "Validating…" : "Validate policy update"}
      </button>
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        The real backend contract for the importer format is pending; the
        demonstration discriminator selects which synthetic validation outcome
        the mock adapter returns. No file content is parsed in the frontend.
      </p>
    </div>
  );
}
