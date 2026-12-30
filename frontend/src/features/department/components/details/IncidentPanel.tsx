import { Link } from "react-router-dom";
import type { IncidentSummary } from "../../api/contracts";

export function IncidentPanel({ incident }: { incident: IncidentSummary }) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        One incident can group several citizen complaints and department work
        orders. Duplicate complaints are not deleted — each citizen keeps an
        independent grievance reference and feedback lifecycle.
      </p>
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
          gap: "1rem",
          margin: 0,
        }}
      >
        {(
          [
            ["Incident reference", incident.incidentId],
            ["Incident category", incident.category],
            ["Incident status", incident.incidentStatus ?? "Unknown"],
            ["Broad affected locality", incident.broadLocality ?? "—"],
          ] as Array<[string, string]>
        ).map(([label, value]) => (
          <div key={label}>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              {label}
            </dt>
            <dd style={{ margin: "0.25rem 0 0" }}>{value}</dd>
          </div>
        ))}
      </dl>
      {incident.sharedSummary && (
        <p style={{ margin: "1rem 0 0", fontSize: "0.875rem" }}>
          <strong>Shared problem summary:</strong> {incident.sharedSummary}
        </p>
      )}
      <p style={{ margin: "1rem 0 0.25rem", fontSize: "0.875rem" }}>
        <strong>Related grievance references:</strong>{" "}
        {incident.relatedGrievanceRefs.length} citizen complaint(s) —{" "}
        {incident.relatedGrievanceRefs.join(", ")}
      </p>
      <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
        <strong>Linked work orders:</strong>{" "}
        {incident.linkedWorkOrderIds.length}
      </p>
      <ul
        style={{
          margin: "0.5rem 0 0",
          paddingLeft: "1.25rem",
          fontSize: "0.875rem",
        }}
      >
        {incident.linkedWorkOrderIds.map((id) => (
          <li key={id}>
            <Link to={`/department/work-orders/${id}`}>{id}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
