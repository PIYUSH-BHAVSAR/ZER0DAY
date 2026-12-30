import type { EvidenceMetadata as EvidenceMetadataType } from "../../api/contracts";
import { describeCaptureTimestamp } from "../../utils/evidenceValidation";
import { formatISTDateTime } from "../../../../shared/utils/format";

function labeledRow(
  label: string,
  value: string | undefined,
): [string, string] {
  return [label, value ?? "Unknown"];
}

export function EvidenceMetadataPanel({
  metadata,
}: {
  metadata: EvidenceMetadataType;
}) {
  const captureTs = describeCaptureTimestamp(metadata);
  const rows: Array<[string, string]> = [
    ["Evidence stage", metadata.stage],
    ["Capture source", metadata.captureSource.replace("_", " ")],
    ["Uploader role", metadata.uploaderRole.replace(/_/g, " ")],
    labeledRow("Uploader reference", metadata.uploaderRef),
    [
      captureTs.label,
      captureTs.value.startsWith("2026") || captureTs.value.startsWith("20")
        ? formatISTDateTime(captureTs.value)
        : captureTs.value,
    ],
    labeledRow(
      "File selection time (not capture time for uploads)",
      metadata.fileSelectedAt
        ? formatISTDateTime(metadata.fileSelectedAt)
        : undefined,
    ),
    labeledRow(
      "Server receipt time",
      metadata.serverReceiptAt
        ? formatISTDateTime(metadata.serverReceiptAt)
        : undefined,
    ),
    labeledRow("Filename", metadata.fileName),
    labeledRow(
      "File size",
      metadata.fileSizeKb !== undefined
        ? `${metadata.fileSizeKb} KB`
        : undefined,
    ),
    labeledRow("File type", metadata.fileType),
  ];

  const loc = metadata.location;
  let locationLine = "Not recorded";
  if (loc?.permissionDenied) {
    locationLine = "Permission denied — no coordinates recorded";
  } else if (loc?.latitude !== undefined) {
    const mockNote =
      loc.source === "SYNTHETIC_MOCK"
        ? " (synthetic demonstration coordinates — not a real device reading)"
        : "";
    locationLine = `${loc.latitude.toFixed(4)}, ${loc.longitude?.toFixed(4)} ±${loc.accuracyMeters}m${mockNote}`;
  }

  rows.push(["Location", locationLine]);
  if (metadata.note) rows.push(["Officer note", metadata.note]);

  return (
    <dl
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
        gap: "1rem",
        margin: 0,
        fontSize: "0.875rem",
      }}
    >
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt
            style={{
              fontSize: "0.75rem",
              fontWeight: 600,
              color: "var(--color-text-secondary)",
              textTransform: "uppercase",
            }}
          >
            {label}
          </dt>
          <dd style={{ margin: "0.25rem 0 0" }}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
