import { useParams } from "react-router-dom";
import { mockWorkOrders } from "../fixtures/department.fixtures";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { StatusBadge } from "../../../shared/components/dashboard/common/StatusBadge";
import { PriorityBadge } from "../../../shared/components/dashboard/common/PriorityBadge";
import { SLACountdown } from "../../../shared/components/dashboard/common/SLACountdown";
import { EventTimeline } from "../../../shared/components/dashboard/common/EventTimeline";
import { PlannedFeature } from "../../../shared/components/dashboard/common/PlannedFeature";
import type { TimelineEvent } from "../../../shared/components/dashboard/common/EventTimeline";

const FIXTURE_EVENTS: TimelineEvent[] = [
  {
    id: "evt-1",
    title: "Work Order Created",
    actor: "System (AI Intake Agent)",
    timestamp: "2026-12-01T05:30:00Z",
    description: "Work order generated from grievance via AI classification.",
  },
  {
    id: "evt-2",
    title: "Assigned to Officer",
    actor: "Admin System",
    timestamp: "2026-12-01T07:00:00Z",
    description: "Automatically assigned to department officer.",
  },
  {
    id: "evt-3",
    title: "Status Updated to In Progress",
    actor: "Demo Officer",
    timestamp: "2026-12-02T09:00:00Z",
    description: "Officer began field inspection.",
  },
];

export function WorkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const workOrder = mockWorkOrders.find((wo) => wo.id === id);

  if (!workOrder) {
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

  return (
    <div>
      <PageHeader
        title={`Work Order ${workOrder.id}`}
        subtitle={workOrder.title}
        backPath="/department/work-orders"
      />

      <SectionCard title="Work Order Details">
        <dl
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
            gap: "1rem",
          }}
        >
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              ID
            </dt>
            <dd style={{ marginTop: "0.25rem", fontWeight: 600 }}>
              {workOrder.id}
            </dd>
          </div>
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Status
            </dt>
            <dd style={{ marginTop: "0.25rem" }}>
              <StatusBadge type="work-order" status={workOrder.status} />
            </dd>
          </div>
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Priority
            </dt>
            <dd style={{ marginTop: "0.25rem" }}>
              <PriorityBadge priority={workOrder.priority} />
            </dd>
          </div>
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Category
            </dt>
            <dd style={{ marginTop: "0.25rem" }}>{workOrder.category}</dd>
          </div>
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Department
            </dt>
            <dd style={{ marginTop: "0.25rem" }}>{workOrder.departmentName}</dd>
          </div>
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Broad Location
            </dt>
            <dd style={{ marginTop: "0.25rem" }}>
              {workOrder.broadLocation ?? "—"}
            </dd>
          </div>
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Owner
            </dt>
            <dd style={{ marginTop: "0.25rem" }}>
              {workOrder.ownerName ?? "—"}
            </dd>
          </div>
          <div>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Deadline
            </dt>
            <dd style={{ marginTop: "0.25rem" }}>
              <SLACountdown
                deadlineAt={workOrder.deadlineAt}
                slaRisk={workOrder.slaRisk}
              />
            </dd>
          </div>
          {workOrder.incidentId && (
            <div>
              <dt
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "var(--color-text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Incident
              </dt>
              <dd style={{ marginTop: "0.25rem" }}>{workOrder.incidentId}</dd>
            </div>
          )}
          {workOrder.dependencyIds.length > 0 && (
            <div>
              <dt
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "var(--color-text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                Blocked By
              </dt>
              <dd style={{ marginTop: "0.25rem" }}>
                {workOrder.dependencyIds.join(", ")}
              </dd>
            </div>
          )}
        </dl>
      </SectionCard>

      <SectionCard title="Activity Timeline">
        <EventTimeline events={FIXTURE_EVENTS} />
      </SectionCard>

      <PlannedFeature
        title="Kanban Board and Evidence Workflow"
        phase="Phase 02"
      />
    </div>
  );
}
