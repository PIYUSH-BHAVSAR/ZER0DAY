import React from "react";
import { adminApi } from "../api/index";
import type { ActionResult } from "../api/contracts";
import { useSLAConfigurations } from "../hooks/useAdminData";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { ConfirmDialog } from "../../../shared/components/dashboard/common/ConfirmDialog";
import { SLAConfigurationForm } from "../components/escalations/SLAConfigurationForm";

export function SLAConfigPage() {
  const { data, loading, error, refetch } = useSLAConfigurations();
  const [pendingValues, setPendingValues] = React.useState<{
    scope: string;
    initial: number;
    supervisor: number;
    senior: number;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<ActionResult | null>(null);

  async function confirmUpdate() {
    if (!pendingValues) return;
    setSubmitting(true);
    try {
      const outcome = await adminApi.updateSLAConfiguration({
        categoryOrScope: pendingValues.scope,
        initialSlaDays: pendingValues.initial,
        supervisorEscalationDays: pendingValues.supervisor,
        seniorOfficerEscalationDays: pendingValues.senior,
      });
      setResult(outcome);
      if (outcome.success) refetch();
    } catch (err: unknown) {
      setResult({
        simulated: true,
        success: false,
        message: err instanceof Error ? err.message : "SLA update failed.",
      });
    } finally {
      setSubmitting(false);
      setPendingValues(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="SLA Configuration"
        subtitle="Category-level initial SLA and escalation durations — backend validation remains mandatory"
      />
      <DemoModeBanner />
      {error && <ErrorState message={error} onRetry={refetch} />}
      {loading && !data ? (
        <LoadingState />
      ) : (
        <SectionCard title="Officer-level SLA configuration">
          <SLAConfigurationForm
            configurations={data ?? []}
            pending={submitting}
            lastResult={result}
            onUpdate={(scope, values) => setPendingValues({ scope, ...values })}
          />
        </SectionCard>
      )}
      <ConfirmDialog
        open={pendingValues !== null}
        title="Confirm SLA configuration update"
        message={
          pendingValues
            ? `Update ${pendingValues.scope} to initial SLA ${pendingValues.initial} days, supervisor escalation +${pendingValues.supervisor} days and senior officer escalation +${pendingValues.senior} days?`
            : ""
        }
        onConfirm={() => void confirmUpdate()}
        onCancel={() => setPendingValues(null)}
      />
    </div>
  );
}
