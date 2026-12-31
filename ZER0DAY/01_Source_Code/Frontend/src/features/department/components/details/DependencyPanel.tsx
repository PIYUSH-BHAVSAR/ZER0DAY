import { Link } from "react-router-dom";
import type { WorkOrderDependency } from "../../api/contracts";
import { StatusBadge } from "../../../../shared/components/dashboard/common/StatusBadge";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

function DependencyRow({ dep }: { dep: WorkOrderDependency }) {
  return (
    <li>
      <p style={{ margin: 0, fontSize: "0.875rem" }}>
        <Link to={`/department/work-orders/${dep.workOrderId}`}>
          {dep.workOrderId}
        </Link>
        {dep.title ? ` — ${dep.title}` : ""}
        {dep.parallel ? " · independent parallel task" : ""}
      </p>
      <p
        style={{
          margin: "0.25rem 0 0",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Department: {dep.departmentName ?? "Unknown"} · Status:{" "}
        {dep.status ? (
          <StatusBadge type="work-order" status={dep.status} />
        ) : (
          "Unknown"
        )}
        {dep.blockingReason ? ` · ${dep.blockingReason}` : ""}
      </p>
    </li>
  );
}

export function DependencyPanel({
  dependencies,
}: {
  dependencies: WorkOrderDependency[];
}) {
  if (dependencies.length === 0) {
    return (
      <EmptyState message="No dependency relationships are recorded for this work order." />
    );
  }

  const prerequisites = dependencies.filter(
    (d) => d.direction === "PREREQUISITE",
  );
  const dependents = dependencies.filter((d) => d.direction === "DEPENDENT");

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Dependencies are supplied by the backend. Blocked work orders cannot
        start until the backend permits it.
      </p>
      <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.875rem" }}>
        Prerequisite work orders
      </h4>
      {prerequisites.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          None — this work order has no prerequisites.
        </p>
      ) : (
        <ul
          style={{
            margin: 0,
            paddingLeft: "1.25rem",
            display: "grid",
            gap: "0.75rem",
          }}
        >
          {prerequisites.map((dep) => (
            <DependencyRow key={dep.workOrderId} dep={dep} />
          ))}
        </ul>
      )}
      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
        Dependent work orders
      </h4>
      {dependents.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          None.
        </p>
      ) : (
        <ul
          style={{
            margin: 0,
            paddingLeft: "1.25rem",
            display: "grid",
            gap: "0.75rem",
          }}
        >
          {dependents.map((dep) => (
            <DependencyRow key={dep.workOrderId} dep={dep} />
          ))}
        </ul>
      )}
    </div>
  );
}
