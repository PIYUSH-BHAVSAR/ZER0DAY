import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { PlannedFeature } from "../../../shared/components/dashboard/common/PlannedFeature";

export function EscalationsPage() {
  return (
    <div>
      <PageHeader title="Escalations" />
      <PlannedFeature title="Escalations" phase="Phase 02" />
    </div>
  );
}
