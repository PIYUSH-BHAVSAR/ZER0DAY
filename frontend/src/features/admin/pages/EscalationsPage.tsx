import React from "react";
import { useEscalations } from "../hooks/useAdminData";
import type { EscalationRecord } from "../api/contracts";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { EscalationQueueTable } from "../components/escalations/EscalationQueue";
import { EscalationDetail } from "../components/escalations/EscalationDetail";

const QUEUE_OPTIONS: {
  value: EscalationRecord["queue"] | "";
  label: string;
}[] = [
  { value: "", label: "All queues" },
  { value: "PREDICTED_RISK", label: "Predicted SLA risk" },
  { value: "ACTUAL_BREACH", label: "Actual SLA breach" },
  { value: "SUPERVISOR", label: "Supervisor escalation" },
  { value: "SENIOR_OFFICER", label: "Senior officer escalation" },
  { value: "URGENT_SILENT_CITIZEN", label: "Urgent silent citizen" },
  { value: "REOPENED_DISPUTE", label: "Reopened or disputed grievance" },
  {
    value: "MANDATORY_HUMAN_INTERVENTION",
    label: "Mandatory human intervention",
  },
];

export function EscalationsPage() {
  const { data, loading, error, refetch } = useEscalations();
  const [queue, setQueue] = React.useState<string>("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const visible = (data ?? []).filter((r) => !queue || r.queue === queue);
  const selected = visible.find((r) => r.id === selectedId) ?? null;

  return (
    <div>
      <PageHeader
        title="Escalation Management"
        subtitle="Predicted risk and actual breaches stay distinct — the frontend never triggers escalations"
      />
      <DemoModeBanner />
      {error && <ErrorState message={error} onRetry={refetch} />}
      {loading && !data ? (
        <LoadingState />
      ) : (
        <>
          <label
            htmlFor="escalation-queue"
            style={{
              display: "block",
              fontSize: "0.75rem",
              fontWeight: 600,
              marginBottom: "0.25rem",
            }}
          >
            Escalation queue
          </label>
          <select
            id="escalation-queue"
            value={queue}
            onChange={(e) => setQueue(e.target.value)}
            style={{
              marginBottom: "1rem",
              padding: "0.375rem 0.5rem",
              border: "1px solid var(--color-border)",
              borderRadius: "0.375rem",
            }}
          >
            {QUEUE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <SectionCard title="Escalation records">
            <EscalationQueueTable
              records={visible}
              loading={loading}
              onSelect={setSelectedId}
            />
          </SectionCard>
          {selected && (
            <SectionCard title={`Escalation detail ${selected.id}`}>
              <EscalationDetail record={selected} />
            </SectionCard>
          )}
        </>
      )}
    </div>
  );
}
