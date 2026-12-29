import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { PlannedFeature } from "../../../shared/components/dashboard/common/PlannedFeature";

export function DemoClockPage() {
  return (
    <div>
      <PageHeader title="Demo Clock" />
      <PlannedFeature title="Demo Clock" phase="Phase 02" />
    </div>
  );
}
