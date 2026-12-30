import React from "react";
import { useCurrentRole } from "../../../shared/auth/DevRoleContext";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { EmptyState } from "../../../shared/components/dashboard/common/EmptyState";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { useHumanReviewQueue } from "../hooks/useDepartmentData";
import { HumanReviewCard } from "../components/review/HumanReviewCard";

const AUTHORIZED_ROLES = ["DEPARTMENT_OFFICER", "SUPERVISOR", "SENIOR_OFFICER"];

export function DepartmentReviewPage() {
  const { data, loading, error, refetch } = useHumanReviewQueue();
  const role = useCurrentRole();
  const [notice, setNotice] = React.useState<string | null>(null);
  const canAct = AUTHORIZED_ROLES.includes(role);

  return (
    <div>
      <PageHeader
        title="Human Review Queue"
        subtitle="Authorized department review items — sensitive items are restricted"
      />
      <DemoModeBanner />
      {notice && (
        <p
          role="status"
          style={{
            margin: "0 0 1rem",
            fontWeight: 600,
            color: "var(--color-info)",
          }}
        >
          {notice}
        </p>
      )}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && data && data.length === 0 && (
        <EmptyState message="No review items are pending for your department." />
      )}
      {!loading && !error && data && data.length > 0 && (
        <div style={{ display: "grid", gap: "1rem" }}>
          {data.map((item) => (
            <HumanReviewCard
              key={item.reviewId}
              item={item}
              canAct={canAct}
              onAction={(action, reviewId) =>
                setNotice(
                  `Simulated review action recorded: ${action.replace(/_/g, " ")} on ${reviewId}. No backend mutation occurred.`,
                )
              }
            />
          ))}
        </div>
      )}
      {!canAct && !loading && !error && (
        <p
          style={{
            marginTop: "1rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Current role ({role}) cannot perform review actions. Backend
          authorization remains mandatory for every review decision.
        </p>
      )}
    </div>
  );
}
