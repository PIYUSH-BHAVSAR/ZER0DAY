import type { Hotspot } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";

const COLUMNS = [
  { key: "hotspotId", header: "Hotspot" },
  { key: "broadLocality", header: "Broad locality" },
  { key: "category", header: "Category" },
  { key: "departmentName", header: "Department" },
  { key: "independentIncidentCount", header: "Independent incidents" },
  { key: "associatedComplaintCount", header: "Associated complaints" },
  { key: "duplicateReportCount", header: "Duplicate reports" },
  { key: "recurrenceSeverity", header: "Recurrence severity" },
];

export function HotspotTable({
  hotspots,
  loading,
  onSelect,
}: {
  hotspots: Hotspot[];
  loading: boolean;
  onSelect: (hotspotId: string) => void;
}) {
  return (
    <DataTable<Hotspot>
      columns={COLUMNS}
      data={hotspots}
      loading={loading}
      error={null}
      emptyMessage="No hotspots match the selected filters."
      onRowClick={(row) => onSelect(row.hotspotId)}
    />
  );
}
