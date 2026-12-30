import React from "react";
import type { EvidenceRecord } from "../../api/contracts";
import { EvidenceMetadataPanel } from "./EvidenceMetadata";
import { formatISTDateTime } from "../../../../shared/utils/format";

function EvidenceImage({
  record,
  label,
}: {
  record: EvidenceRecord;
  label: string;
}) {
  if (!record.previewAvailable) {
    return (
      <div>
        <p
          style={{
            fontWeight: 600,
            fontSize: "0.875rem",
            marginBottom: "0.5rem",
          }}
        >
          {label} — {record.evidenceId}
        </p>
        <div
          style={{
            border: "1px dashed var(--color-border)",
            borderRadius: "0.5rem",
            padding: "2rem",
            textAlign: "center",
            color: "var(--color-text-secondary)",
            fontSize: "0.8125rem",
          }}
        >
          Preview unavailable — the authorized URL may have expired. Re-retrieve
          from the backend.
        </div>
        <details style={{ marginTop: "0.5rem" }}>
          <summary style={{ fontSize: "0.75rem", cursor: "pointer" }}>
            Evidence metadata
          </summary>
          <div style={{ marginTop: "0.5rem" }}>
            <EvidenceMetadataPanel metadata={record.metadata} />
          </div>
        </details>
      </div>
    );
  }

  return (
    <div>
      <p
        style={{
          fontWeight: 600,
          fontSize: "0.875rem",
          marginBottom: "0.5rem",
        }}
      >
        {label} — {record.evidenceId}
      </p>
      <div
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: "0.5rem",
          overflow: "hidden",
          background: "#000",
          marginBottom: "0.5rem",
        }}
      >
        <div
          role="img"
          aria-label={`${label} evidence preview (private — demo placeholder)`}
          style={{
            width: "100%",
            height: "10rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#94A3B8",
            fontSize: "0.75rem",
            textAlign: "center",
            padding: "0.5rem",
          }}
        >
          [Private evidence placeholder]
          <br />
          {record.previewUrl?.includes("expired")
            ? "Expired preview"
            : "Authorized retrieval only"}
        </div>
      </div>
      <p
        style={{
          margin: "0 0 0.25rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        {record.metadata.uploaderRole.replace(/_/g, " ")} ·{" "}
        {record.metadata.serverReceiptAt
          ? formatISTDateTime(record.metadata.serverReceiptAt)
          : "Receipt time unknown"}{" "}
        · Verification: {record.verificationState}
      </p>
      <details style={{ marginTop: "0.25rem" }}>
        <summary style={{ fontSize: "0.75rem", cursor: "pointer" }}>
          Evidence metadata
        </summary>
        <div style={{ marginTop: "0.5rem" }}>
          <EvidenceMetadataPanel metadata={record.metadata} />
        </div>
      </details>
    </div>
  );
}

export function BeforeAfterComparison({
  beforeRecords,
  afterRecords,
}: {
  beforeRecords: EvidenceRecord[];
  afterRecords: EvidenceRecord[];
}) {
  const [beforeIdx, setBeforeIdx] = React.useState(0);
  const [afterIdx, setAfterIdx] = React.useState(0);
  const before = beforeRecords[beforeIdx];
  const after = afterRecords[afterIdx];

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Earlier evidence is never replaced — select a previous version below.
        Private image content is never exposed through public URLs; authorized
        retrieval is required.
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(16rem, 1fr))",
          gap: "1.5rem",
        }}
      >
        <div>
          {beforeRecords.length === 0 ? (
            <div>
              <p style={{ fontWeight: 600, fontSize: "0.875rem" }}>
                Before evidence
              </p>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  fontSize: "0.875rem",
                }}
              >
                No before evidence recorded yet.
              </p>
            </div>
          ) : (
            <>
              {beforeRecords.length > 1 && (
                <label
                  htmlFor="before-select"
                  style={{
                    fontSize: "0.75rem",
                    display: "block",
                    marginBottom: "0.25rem",
                  }}
                >
                  Select before version:
                </label>
              )}
              {beforeRecords.length > 1 && (
                <select
                  id="before-select"
                  value={beforeIdx}
                  onChange={(e) => setBeforeIdx(Number(e.target.value))}
                  style={{ marginBottom: "0.5rem", fontSize: "0.875rem" }}
                >
                  {beforeRecords.map((r, i) => (
                    <option key={r.evidenceId} value={i}>
                      {r.evidenceId}
                    </option>
                  ))}
                </select>
              )}
              {before && (
                <EvidenceImage record={before} label="Before evidence" />
              )}
            </>
          )}
        </div>
        <div>
          {afterRecords.length === 0 ? (
            <div>
              <p style={{ fontWeight: 600, fontSize: "0.875rem" }}>
                After evidence
              </p>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  fontSize: "0.875rem",
                }}
              >
                No after evidence recorded yet.
              </p>
            </div>
          ) : (
            <>
              {afterRecords.length > 1 && (
                <label
                  htmlFor="after-select"
                  style={{
                    fontSize: "0.75rem",
                    display: "block",
                    marginBottom: "0.25rem",
                  }}
                >
                  Select after version:
                </label>
              )}
              {afterRecords.length > 1 && (
                <select
                  id="after-select"
                  value={afterIdx}
                  onChange={(e) => setAfterIdx(Number(e.target.value))}
                  style={{ marginBottom: "0.5rem", fontSize: "0.875rem" }}
                >
                  {afterRecords.map((r, i) => (
                    <option key={r.evidenceId} value={i}>
                      {r.evidenceId}
                    </option>
                  ))}
                </select>
              )}
              {after && <EvidenceImage record={after} label="After evidence" />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
