import React from "react";
import { superAdminApi } from "../api/index";
import type { AdvanceClockResult } from "../api/contracts";
import {
  useDemoClockState,
  useDemoClockHistory,
} from "../hooks/useSuperAdminData";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { DemoModeNotice } from "../components/demo/DemoModeNotice";
import { DemoClockCard } from "../components/demo/DemoClockCard";
import { AdvanceClockDialog } from "../components/demo/AdvanceClockDialog";
import { EscalationResultTable } from "../components/demo/EscalationResultTable";
import { DemoClockHistory } from "../components/demo/DemoClockHistory";
import { resetMockSuperAdminStore } from "../api/mock";

const IS_DEV = import.meta.env.VITE_DASHBOARD_API_MODE !== "real";

export function DemoClockPage() {
  const clockState = useDemoClockState();
  const clockHistory = useDemoClockHistory();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [pendingDays, setPendingDays] = React.useState<1 | 3>(1);
  const [pending, setPending] = React.useState(false);
  const [lastResult, setLastResult] = React.useState<AdvanceClockResult | null>(
    null,
  );

  async function advance(days: 1 | 3) {
    setPending(true);
    setLastResult(null);
    try {
      const result = await superAdminApi.advanceDemoClock({
        advancementDays: days,
      });
      setLastResult(result);
      if (result.success) {
        setDialogOpen(false);
        clockState.refetch();
        clockHistory.refetch();
      }
    } catch (err: unknown) {
      setLastResult({
        simulated: true,
        success: false,
        message:
          err instanceof Error ? err.message : "Clock advancement failed.",
        escalations: [],
      });
    } finally {
      setPending(false);
    }
  }

  function handleReset() {
    resetMockSuperAdminStore();
    setLastResult(null);
    clockState.refetch();
    clockHistory.refetch();
  }

  return (
    <div>
      <PageHeader
        title="Demo Clock"
        subtitle="Protected hackathon demonstration feature — no real server or OS clock is modified"
      />
      <DemoModeNotice />
      {clockState.loading ? (
        <LoadingState />
      ) : clockState.error ? (
        <ErrorState message={clockState.error} onRetry={clockState.refetch} />
      ) : (
        <>
          <SectionCard title="Simulated clock controls">
            <DemoClockCard
              state={clockState.data!}
              onAdvance1Day={() => {
                setPendingDays(1);
                setDialogOpen(true);
              }}
              onAdvance3Days={() => {
                setPendingDays(3);
                setDialogOpen(true);
              }}
            />
          </SectionCard>
          {lastResult && (
            <SectionCard title="Last advancement result">
              <p
                role="status"
                style={{
                  margin: "0 0 0.75rem",
                  fontWeight: 600,
                  color: lastResult.success
                    ? "var(--color-success)"
                    : "var(--color-danger)",
                  fontSize: "0.875rem",
                }}
              >
                {lastResult.simulated ? "[Simulated] " : ""}
                {lastResult.message}
                {lastResult.noop ? " (no-op)" : ""}
              </p>
              {lastResult.escalations.length > 0 && (
                <EscalationResultTable escalations={lastResult.escalations} />
              )}
            </SectionCard>
          )}
          <SectionCard title="Clock advancement history">
            <DemoClockHistory
              history={clockHistory.data ?? []}
              isDev={IS_DEV}
              onReset={IS_DEV ? handleReset : undefined}
            />
          </SectionCard>
          <AdvanceClockDialog
            open={dialogOpen}
            clockState={clockState.data!}
            days={pendingDays}
            pending={pending}
            result={lastResult}
            onConfirm={() => void advance(pendingDays)}
            onCancel={() => setDialogOpen(false)}
          />
        </>
      )}
    </div>
  );
}
