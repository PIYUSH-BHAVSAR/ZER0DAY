import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { PlannedFeature } from "../../../shared/components/dashboard/common/PlannedFeature";

export function DepartmentReviewPage() {
  return (
    <div>
      <PageHeader title="Human Review Queue" />
      <PlannedFeature title="Human Review Queue" phase="Phase 02" />
    </div>
  );
}
