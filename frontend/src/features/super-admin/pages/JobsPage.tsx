import React from "react";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import {
  useJobExecutions,
  useNotificationDeliveries,
  useSchedulerStatus,
  useToolExecutions,
} from "../hooks/useSuperAdminData";
import { SchedulerStatusCard } from "../components/jobs/SchedulerStatus";
import { JobExecutionTable } from "../components/jobs/JobExecutionTable";
import { ToolExecutionTable } from "../components/jobs/ToolExecutionTable";
import { NotificationDeliveryTable } from "../components/jobs/NotificationDeliveryTable";
import type { JobExecution } from "../api/contracts";

export function JobsPage() {
  const scheduler = useSchedulerStatus();
  const jobs = useJobExecutions();
  const tools = useToolExecutions();
  const notifications = useNotificationDeliveries();
  const [selectedJob, setSelectedJob] = React.useState<JobExecution | null>(
    null,
  );

  return (
    <div>
      <PageHeader
        title="Scheduler and Background Jobs"
        subtitle="Job execution history, tool calls and notification delivery"
      />
      <DemoModeBanner />
      <SectionCard title="Scheduler status">
        {scheduler.loading ? (
          <LoadingState />
        ) : scheduler.error ? (
          <ErrorState message={scheduler.error} onRetry={scheduler.refetch} />
        ) : (
          <SchedulerStatusCard status={scheduler.data!} />
        )}
      </SectionCard>
      <SectionCard title="Job execution history">
        <JobExecutionTable
          jobs={jobs.data ?? []}
          loading={jobs.loading}
          onSelect={(jobId) => {
            const found = jobs.data?.find((j) => j.jobId === jobId) ?? null;
            setSelectedJob(found);
          }}
        />
      </SectionCard>
      {selectedJob && (
        <SectionCard title={`Job detail — ${selectedJob.jobId}`}>
          <dl
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
              gap: "1rem",
              margin: 0,
              fontSize: "0.875rem",
            }}
          >
            {(
              [
                ["Job type", selectedJob.jobType],
                ["Status", selectedJob.status],
                ["Attempt", String(selectedJob.attemptNumber)],
                ["Retries", String(selectedJob.retryCount)],
                ["Trigger ref", selectedJob.triggerReference ?? "—"],
                ["Error", selectedJob.sanitizedError ?? "—"],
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
        </SectionCard>
      )}
      <SectionCard title="Tool and webhook executions">
        <ToolExecutionTable tools={tools.data ?? []} loading={tools.loading} />
      </SectionCard>
      <SectionCard title="Notification delivery">
        <NotificationDeliveryTable
          deliveries={notifications.data ?? []}
          loading={notifications.loading}
        />
      </SectionCard>
    </div>
  );
}
