import React from "react";
import { useParams } from "react-router-dom";
import type { ActionResult, WorkOrderStatus } from "../api/contracts";
import { departmentApi } from "../api/index";
import {
  useDepartmentDirectory,
  useWorkOrderDetail,
} from "../hooks/useDepartmentData";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { StatusBadge } from "../../../shared/components/dashboard/common/StatusBadge";
import { PriorityBadge } from "../../../shared/components/dashboard/common/PriorityBadge";
import { SLACountdown } from "../../../shared/components/dashboard/common/SLACountdown";
import { EventTimeline } from "../../../shared/components/dashboard/common/EventTimeline";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import type { TimelineEvent } from "../../../shared/components/dashboard/common/EventTimeline";
import { GrievanceSummary } from "../components/details/GrievanceSummary";
import { AIDecisionPanel } from "../components/details/AIDecisionPanel";
import { HistoricalRAGPanel } from "../components/details/HistoricalRAGPanel";
import { MunicipalRAGPanel } from "../components/details/MunicipalRAGPanel";
import { ResolutionPlan } from "../components/details/ResolutionPlan";
import { DependencyPanel } from "../components/details/DependencyPanel";
import { SLADetailsPanel } from "../components/details/SLADetailsPanel";
import { IncidentPanel } from "../components/details/IncidentPanel";
import { TransferHistory } from "../components/details/TransferHistory";
import { WorkOrderActions } from "../components/actions/WorkOrderActions";
import { TransferDialog } from "../components/actions/TransferDialog";
import { ProgressUpdateDialog } from "../components/actions/ProgressUpdateDialog";
import { EvidenceWorkspace } from "../components/evidence/EvidenceWorkspace";

const PROGRESS_OPTIONS: Record<string, WorkOrderStatus[]> = {
  IN_PROGRESS: ["EVIDENCE_REVIEW", "COMPLETED"],
  READY: ["IN_PROGRESS"],
};

export function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, refetch } = useWorkOrderDetail(id);
  const departments = useDepartmentDirectory();

  const [actionPending, setActionPending] = React.useState(false);
  const [actionResult, setActionResult] = React.useState<ActionResult | null>(
    null,
  );
  const [transferOpen, setTransferOpen] = React.useState(false);
  const [transferResult, setTransferResult] =
    React.useState<ActionResult | null>(null);
  const [progressOpen, setProgressOpen] = React.useState(false);
  const [progressResult, setProgressResult] =
    React.useState<ActionResult | null>(null);

  if (loading) {
    return (
      <div>
        <PageHeader
          title={`Work Order ${id ?? ""}`}
          backPath="/department/work-orders"
        />
        <LoadingState />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader
          title={`Work Order ${id ?? ""}`}
          backPath="/department/work-orders"
        />
        <ErrorState message={error} onRetry={refetch} />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeader
          title="Work Order Not Found"
          backPath="/department/work-orders"
        />
        <p style={{ color: "var(--color-text-secondary)" }}>
          No work order found with ID: {id}
        </p>
      </div>
    );
  }

  const wo = data.workOrder;

  async function runAction(fn: () => Promise<ActionResult>): Promise<void> {
    setActionPending(true);
    setActionResult(null);
    try {
      const result = await fn();
      setActionResult(result);
      if (result.success) refetch();
    } catch (err: unknown) {
      setActionResult({
        simulated: true,
        success: false,
        message:
          err instanceof Error ? err.message : "Unexpected action failure",
      });
    } finally {
      setActionPending(false);
    }
  }

  const timelineEvents: TimelineEvent[] = data.activity.map((event) => ({
    id: event.id,
    title:
      event.actorType === "AI_SYSTEM"
        ? `${event.title} (AI_SYSTEM)`
        : event.title,
    actor:
      event.actorName ??
      (event.actorType === "AI_SYSTEM" ? "AI System" : "Human"),
    timestamp: event.timestamp,
    description: event.description,
  }));

  const progressOptions = PROGRESS_OPTIONS[wo.status] ?? [];

  return (
    <div>
      <PageHeader
        title={`Work Order ${wo.id}`}
        subtitle={wo.title}
        backPath="/department/work-orders"
      />

      <SectionCard title="Status and allowed actions">
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            flexWrap: "wrap",
            alignItems: "center",
            marginBottom: "1rem",
          }}
        >
          <StatusBadge type="work-order" status={wo.status} />
          <PriorityBadge priority={wo.priority} />
          <SLACountdown deadlineAt={wo.deadlineAt} slaRisk={wo.slaRisk} />
        </div>
        <WorkOrderActions
          workOrder={wo}
          pending={actionPending}
          lastResult={actionResult}
          onStart={() =>
            void runAction(() => departmentApi.startWorkOrder(wo.id))
          }
          onProgress={() => {
            setProgressResult(null);
            setProgressOpen(true);
          }}
          onTransfer={() => {
            setTransferResult(null);
            setTransferOpen(true);
          }}
          onRequestReview={() =>
            void runAction(() =>
              departmentApi.requestHumanReview(
                wo.id,
                "Officer requested manual confirmation.",
              ),
            )
          }
        />
      </SectionCard>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)",
          gap: "1.5rem",
          alignItems: "start",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <SectionCard title="Grievance summary (authorized)">
            <GrievanceSummary grievance={data.grievance} />
          </SectionCard>
          <SectionCard title="AI decision and policy gates">
            <AIDecisionPanel decision={data.aiDecision} />
          </SectionCard>
          <SectionCard title="Historical case evidence (RAG)">
            <HistoricalRAGPanel evidence={data.historicalEvidence} />
          </SectionCard>
          <SectionCard title="Municipal document evidence (RAG)">
            <MunicipalRAGPanel citations={data.municipalEvidence} />
          </SectionCard>
          <SectionCard title="Resolution plan">
            <ResolutionPlan steps={data.resolutionPlan} />
          </SectionCard>
          <SectionCard title="Activity timeline">
            <EventTimeline events={timelineEvents} />
          </SectionCard>
        </div>
        <div style={{ minWidth: 0 }}>
          <SectionCard title="SLA and escalation">
            <SLADetailsPanel sla={data.sla} />
          </SectionCard>
          <SectionCard title="Dependencies">
            <DependencyPanel dependencies={data.dependencies} />
          </SectionCard>
          {data.incident && (
            <SectionCard title="Incident grouping">
              <IncidentPanel incident={data.incident} />
            </SectionCard>
          )}
          <SectionCard title="Transfer history">
            <TransferHistory transfers={data.transfers} />
          </SectionCard>
        </div>
      </div>

      <SectionCard title="Evidence and verification workspace">
        <EvidenceWorkspace
          workOrderId={wo.id}
          allowedActions={wo.allowedActions}
        />
      </SectionCard>

      <TransferDialog
        open={transferOpen}
        currentDepartment={wo.departmentName}
        departments={departments.data ?? []}
        pending={actionPending}
        result={transferResult}
        onSubmit={(destinationDepartmentId, reason, note) => {
          void (async () => {
            setActionPending(true);
            const result = await departmentApi.transferWorkOrder(wo.id, {
              destinationDepartmentId,
              reason,
              note,
            });
            setTransferResult(result);
            setActionPending(false);
            if (result.success) {
              setTransferOpen(false);
              refetch();
            }
          })();
        }}
        onCancel={() => setTransferOpen(false)}
      />

      <ProgressUpdateDialog
        open={progressOpen}
        currentStatus={wo.status}
        allowedStatuses={progressOptions}
        pending={actionPending}
        result={progressResult}
        onSubmit={(status, note) => {
          void (async () => {
            setActionPending(true);
            const result = await departmentApi.updateWorkOrderProgress(wo.id, {
              note,
              status,
            });
            setProgressResult(result);
            setActionPending(false);
            if (result.success) {
              setProgressOpen(false);
              refetch();
            }
          })();
        }}
        onCancel={() => setProgressOpen(false)}
      />
    </div>
  );
}
