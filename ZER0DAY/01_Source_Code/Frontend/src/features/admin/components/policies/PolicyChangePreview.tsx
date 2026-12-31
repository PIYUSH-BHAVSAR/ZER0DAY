import type { PolicyChange, PolicyImpactPreview } from "../../api/contracts";

export function PolicyChangePreview({
  changes,
  impact,
}: {
  changes: PolicyChange[];
  impact: PolicyImpactPreview | null;
}) {
  if (changes.length === 0) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.875rem",
          color: "var(--color-text-secondary)",
        }}
      >
        No preview available yet — validate an update to generate one.
      </p>
    );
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
        Old values versus new values. Original grievance IDs and submission
        dates remain unchanged; baseline deadlines are recalculated by the
        backend only.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.875rem",
          }}
        >
          <thead>
            <tr style={{ borderBottom: "2px solid var(--color-border)" }}>
              <th
                scope="col"
                style={{ textAlign: "left", padding: "0.5rem 0.75rem" }}
              >
                Change type
              </th>
              <th
                scope="col"
                style={{ textAlign: "left", padding: "0.5rem 0.75rem" }}
              >
                Category
              </th>
              <th
                scope="col"
                style={{ textAlign: "left", padding: "0.5rem 0.75rem" }}
              >
                Old value
              </th>
              <th
                scope="col"
                style={{ textAlign: "left", padding: "0.5rem 0.75rem" }}
              >
                New value
              </th>
            </tr>
          </thead>
          <tbody>
            {changes.map((change) => (
              <tr
                key={`${change.kind}-${change.categoryId}-${change.label}`}
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {change.kind.replace(/_/g, " ")}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {change.categoryId} — {change.label}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {change.oldValue ?? "—"}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {change.newValue ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {impact && (
        <>
          <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
            Backend-reported impact preview (counts reported separately)
          </h4>
          <ul
            style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}
          >
            <li>Affected open grievances: {impact.affectedOpenGrievances}</li>
            <li>Affected incidents: {impact.affectedIncidents}</li>
            <li>Affected work orders: {impact.affectedWorkOrders}</li>
            <li>Proposed reassignments: {impact.proposedReassignments}</li>
            <li>
              Recalculated baseline deadlines:{" "}
              {impact.recalculatedBaselineDeadlines}
            </li>
            <li>
              Cases requiring additional information:{" "}
              {impact.casesRequiringInformation}
            </li>
            <li>
              Cases requiring human review: {impact.casesRequiringHumanReview}
            </li>
          </ul>
        </>
      )}
    </div>
  );
}
