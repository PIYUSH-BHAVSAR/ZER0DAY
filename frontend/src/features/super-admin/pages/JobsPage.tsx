import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { PlannedFeature } from "../../../shared/components/dashboard/common/PlannedFeature";

export function JobsPage() {
  return (
    <div>
      <PageHeader title="Jobs" />
      <PlannedFeature title="Jobs" phase="Phase 02" />
    </div>
  );
}
