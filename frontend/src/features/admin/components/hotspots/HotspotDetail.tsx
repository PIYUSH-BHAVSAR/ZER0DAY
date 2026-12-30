import type { Hotspot } from "../../api/contracts";
import { formatISTDate } from "../../../../shared/utils/format";

export function HotspotDetail({ hotspot }: { hotspot: Hotspot }) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Duplicate citizen reports about one incident are grouped — ten
        complaints about one leak remain one incident. Independent recurrences
        after a repair are counted as separate incidents.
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
            ["Broad locality", hotspot.broadLocality],
            ["Issue category", hotspot.category],
            ["Responsible department", hotspot.departmentName],
            ["Independent incidents", String(hotspot.independentIncidentCount)],
            ["Associated complaints", String(hotspot.associatedComplaintCount)],
            [
              "Duplicate reports (not recurrences)",
              String(hotspot.duplicateReportCount),
            ],
            ["Recurrence severity", hotspot.recurrenceSeverity],
          ] as Array<[string, string]>
        ).map(([label, value]) => (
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
      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
        Historical incidents
      </h4>
      <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}>
        {hotspot.historicalIncidents.map((incident) => (
          <li key={incident.incidentRef}>
            {incident.incidentRef} — occurred{" "}
            {formatISTDate(incident.occurredAt)}
            {incident.previousRepairRef
              ? ` · previous repair ${incident.previousRepairRef}`
              : ""}
            {incident.daysSincePrevious !== undefined
              ? ` · ${incident.daysSincePrevious} days after the previous incident`
              : ""}
          </li>
        ))}
      </ul>
      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
        Authorized historical grievance references
      </h4>
      <p style={{ margin: 0, fontSize: "0.875rem" }}>
        {hotspot.authorizedGrievanceRefs.join(", ")}
      </p>
      {hotspot.rootCause ? (
        <>
          <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
            Root-cause hypothesis (advisory — not a verified finding)
          </h4>
          <p style={{ margin: 0, fontSize: "0.875rem" }}>
            {hotspot.rootCause.hypothesis}
          </p>
          <p
            style={{
              margin: "0.5rem 0 0",
              fontSize: "0.8125rem",
              color: "var(--color-text-secondary)",
            }}
          >
            Supporting evidence: {hotspot.rootCause.supportingEvidence}
          </p>
          <p
            style={{
              margin: "0.25rem 0 0",
              fontSize: "0.8125rem",
              color: "var(--color-warning)",
            }}
          >
            Uncertainty: {hotspot.rootCause.uncertainty}
          </p>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem" }}>
            Preventive recommendation (requires admin approval):{" "}
            {hotspot.rootCause.preventiveRecommendation}
          </p>
        </>
      ) : (
        <p
          style={{
            margin: "1rem 0 0",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          No root-cause hypothesis was supplied for this hotspot.
        </p>
      )}
    </div>
  );
}
