import React from "react";
import { useCurrentRole } from "../../../shared/auth/DevRoleContext";
import { adminApi } from "../api/index";
import type { ActionResult } from "../api/contracts";
import { useAdminReviews } from "../hooks/useAdminData";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { EmptyState } from "../../../shared/components/dashboard/common/EmptyState";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { ReviewQueue } from "../components/reviews/ReviewQueue";
import { ReviewDetail } from "../components/reviews/ReviewDetail";
import { ReviewActionDialog } from "../components/reviews/ReviewActionDialog";

const AUTHORIZED_ROLES = ["ADMIN", "SUPER_ADMIN"];

export function ReviewsPage() {
  const { data, loading, error, refetch } = useAdminReviews();
  const role = useCurrentRole();
  const canAct = AUTHORIZED_ROLES.includes(role);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [dialogAction, setDialogAction] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [result, setResult] = React.useState<ActionResult | null>(null);

  const selected = data?.find((item) => item.reviewId === selectedId) ?? null;

  async function confirmAction(note: string) {
    if (!selected || !dialogAction) return;
    setPending(true);
    setResult(null);
    try {
      const outcome = await adminApi.submitReviewDecision(selected.reviewId, {
        action: dialogAction,
        note,
      });
      setResult(outcome);
      if (outcome.success) refetch();
    } catch (err: unknown) {
      setResult({
        simulated: true,
        success: false,
        message:
          err instanceof Error ? err.message : "Unexpected review failure",
      });
    } finally {
      setPending(false);
      setDialogAction(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Human Review Management"
        subtitle="Central review queue — sensitive items are redacted and rejecting an AI proposal never rejects the grievance"
      />
      <DemoModeBanner />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && data && data.length === 0 && (
        <EmptyState message="No review items are pending." />
      )}
      {!loading && !error && data && data.length > 0 && (
        <>
          <SectionCard title="Review queue">
            <ReviewQueue
              items={data}
              canAct={canAct}
              onSelect={(reviewId) => setSelectedId(reviewId)}
            />
          </SectionCard>
          {selected && (
            <SectionCard title={`Review detail ${selected.reviewId}`}>
              <ReviewDetail
                item={selected}
                canAct={canAct}
                onAction={(action) => setDialogAction(action)}
              />
            </SectionCard>
          )}
        </>
      )}
      {result && (
        <p
          role="status"
          style={{
            margin: "1rem 0",
            fontWeight: 600,
            color: result.success
              ? "var(--color-success)"
              : "var(--color-danger)",
          }}
        >
          {result.simulated ? "[Simulated] " : ""}
          {result.message}
          {result.errorCode ? ` (code: ${result.errorCode})` : ""}
        </p>
      )}
      {!canAct && (
        <p
          style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)" }}
        >
          Current role ({role}) cannot perform review actions. Backend
          authorization remains mandatory for every decision.
        </p>
      )}
      <ReviewActionDialog
        open={dialogAction !== null && selected !== null}
        reviewId={selected?.reviewId ?? ""}
        action={dialogAction ?? ""}
        pending={pending}
        result={null}
        onConfirm={(note) => void confirmAction(note)}
        onCancel={() => setDialogAction(null)}
      />
    </div>
  );
}
