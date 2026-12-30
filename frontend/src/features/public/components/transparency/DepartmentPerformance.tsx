import type { PublicDepartmentPerformance } from "../../api/contracts";

export function DepartmentPerformance({
  rows,
}: {
  rows: PublicDepartmentPerformance[];
}) {
  return (
    <div>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.875rem",
          }}
        >
          <thead>
            <tr
              style={{
                borderBottom: "2px solid var(--color-border)",
                background: "#F8FAFC",
              }}
            >
              {[
                "Department",
                "Grievances",
                "Resolved",
                "Closed",
                "Avg resolution (days)",
                "SLA compliance",
              ].map((h) => (
                <th
                  key={h}
                  scope="col"
                  style={{
                    textAlign: "left",
                    padding: "0.5rem 0.75rem",
                    fontWeight: 600,
                    fontSize: "0.75rem",
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.departmentName}
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <td style={{ padding: "0.5rem 0.75rem", fontWeight: 600 }}>
                  {row.departmentName}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {row.publicGrievanceCount}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {row.resolvedCount}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>{row.closedCount}</td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {row.avgResolutionDays !== undefined
                    ? `${row.avgResolutionDays} days`
                    : "—"}
                </td>
                <td style={{ padding: "0.5rem 0.75rem" }}>
                  {row.slaCompliance !== undefined
                    ? `${row.slaCompliance}%`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Unknown (—) means the metric was not reported for this department.
        Resolved and closed are distinct states.
      </p>
    </div>
  );
}
