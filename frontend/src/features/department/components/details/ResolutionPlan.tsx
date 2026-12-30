import { Link } from "react-router-dom";
import type { ResolutionPlanStep } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

const STATUS_LABELS: Record<string, string> = {
  PROPOSED: "Proposed (not executed)",
  APPROVED: "Approved",
  DISPATCHED: "Dispatched work order",
  IN_PROGRESS: "In-progress work",
  COMPLETED: "Completed work",
  FAILED: "Failed execution",
};

export function ResolutionPlan({ steps }: { steps: ResolutionPlanStep[] }) {
  if (steps.length === 0) {
    return (
      <EmptyState message="No resolution plan was proposed for this work order." />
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
        AI-generated plan rendered from backend data — proposed steps have not
        been executed. The plan is not regenerated in the frontend.
      </p>
      <ol
        style={{
          margin: 0,
          paddingLeft: "1.25rem",
          display: "grid",
          gap: "0.75rem",
        }}
      >
        {steps.map((step) => (
          <li key={step.stepNumber} value={step.stepNumber}>
            <p style={{ margin: 0, fontWeight: 600 }}>
              Step {step.stepNumber}: {step.actionTitle} —{" "}
              <span style={{ color: "var(--color-info)" }}>
                {STATUS_LABELS[step.status] ?? step.status}
              </span>
              {step.requiresApproval ? " · requires human approval" : ""}
            </p>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.875rem" }}>
              {step.description}
            </p>
            <p
              style={{
                margin: "0.25rem 0 0",
                fontSize: "0.8125rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Responsible department: {step.departmentName}
              {step.estimatedDurationDays !== undefined
                ? ` · estimated ${step.estimatedDurationDays} day(s)`
                : " · duration unknown"}
              {step.dependencyStepNumbers.length > 0
                ? ` · depends on step(s) ${step.dependencyStepNumbers.join(", ")}`
                : ""}
            </p>
            {step.relatedWorkOrderId && (
              <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem" }}>
                <Link to={`/department/work-orders/${step.relatedWorkOrderId}`}>
                  Related work order {step.relatedWorkOrderId}
                </Link>
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
