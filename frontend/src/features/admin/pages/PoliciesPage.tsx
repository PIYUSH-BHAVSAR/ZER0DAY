import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { PlannedFeature } from "../../../shared/components/dashboard/common/PlannedFeature";

export function PoliciesPage() {
  return (
    <div>
      <PageHeader title="Policies" />
      <PlannedFeature title="Policies" phase="Phase 02" />
    </div>
  );
}
