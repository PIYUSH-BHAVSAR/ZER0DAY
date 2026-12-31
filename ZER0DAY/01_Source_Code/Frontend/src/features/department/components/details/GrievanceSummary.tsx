import type { GrievanceDetail } from "../../api/contracts";
import { StatusBadge } from "../../../../shared/components/dashboard/common/StatusBadge";
import { formatISTDateTime } from "../../../../shared/utils/format";

const LABEL_STYLE = {
  fontSize: "0.75rem",
  fontWeight: 600,
  color: "var(--color-text-secondary)",
  textTransform: "uppercase",
  letterSpacing: "0.04em",
} as const;

export function GrievanceSummary({
  grievance,
}: {
  grievance: GrievanceDetail;
}) {
  const fields: Array<[string, string]> = [
    ["Grievance reference", grievance.grievanceId ?? "Unknown"],
    ["Work order", grievance.workOrderId],
    ["Incident", grievance.incidentId ?? "—"],
    ["Original language", grievance.language ?? "Unknown"],
    ["Submission channel", grievance.channel ?? "Unknown"],
    [
      "Submitted at",
      grievance.submittedAt
        ? formatISTDateTime(grievance.submittedAt)
        : "Unknown",
    ],
    ["Category", grievance.category ?? "Unknown"],
    ["Subcategory", grievance.subcategory ?? "—"],
    ["Department", grievance.departmentName],
    ["Broad locality", grievance.broadLocation ?? "—"],
    ["Assigned officer", grievance.assignedOfficer ?? "Unassigned"],
  ];

  return (
    <div>
      {grievance.sensitive && (
        <p
          role="note"
          style={{
            margin: "0 0 1rem",
            padding: "0.75rem",
            background: "#FEF3C7",
            border: "1px solid var(--color-warning)",
            borderRadius: "0.375rem",
            fontSize: "0.875rem",
          }}
        >
          {grievance.redactionNote ??
            "Sensitive grievance — complaint details are restricted to authorized reviewers."}
        </p>
      )}
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
          gap: "1rem",
          margin: 0,
        }}
      >
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt style={LABEL_STYLE}>{label}</dt>
            <dd
              style={{
                margin: "0.25rem 0 0",
                fontWeight: label.includes("reference") ? 600 : 400,
              }}
            >
              {value}
            </dd>
          </div>
        ))}
        <div>
          <dt style={LABEL_STYLE}>Grievance status</dt>
          <dd style={{ margin: "0.25rem 0 0" }}>
            <StatusBadge
              type="grievance"
              status={grievance.grievanceStatus ?? "UNKNOWN"}
            />
          </dd>
        </div>
      </dl>
      <h4 style={{ margin: "1.25rem 0 0.5rem", fontSize: "0.875rem" }}>
        Citizen-reported complaint (authorized redaction)
      </h4>
      {grievance.originalDescription ? (
        <p style={{ margin: 0, fontSize: "0.875rem" }}>
          {grievance.originalDescription}
        </p>
      ) : (
        <p
          style={{
            margin: 0,
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Restricted — complaint text is not available for this role.
        </p>
      )}
      {grievance.translatedDescription && (
        <>
          <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
            Translated summary (authorized)
          </h4>
          <p style={{ margin: 0, fontSize: "0.875rem" }}>
            {grievance.translatedDescription}
          </p>
        </>
      )}
      <h4 style={{ margin: "1.25rem 0 0.5rem", fontSize: "0.875rem" }}>
        Authorized attachment metadata
      </h4>
      {grievance.attachments.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          No attachments available (or restricted).
        </p>
      ) : (
        <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}>
          {grievance.attachments.map((att) => (
            <li key={att.name}>
              {att.name} · {att.mediaType}
              {att.stage ? ` · stage: ${att.stage}` : ""}
              {att.sizeKb ? ` · ${att.sizeKb} KB` : ""}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
