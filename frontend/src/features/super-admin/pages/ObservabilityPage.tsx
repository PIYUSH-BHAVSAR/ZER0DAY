import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { PlannedFeature } from "../../../shared/components/dashboard/common/PlannedFeature";

export function ObservabilityPage() {
  return (
    <div>
      <PageHeader title="Observability" />
      <PlannedFeature title="Observability" phase="Phase 02" />
    </div>
  );
}
