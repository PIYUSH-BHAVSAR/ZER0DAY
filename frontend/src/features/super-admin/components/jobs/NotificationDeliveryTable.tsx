import type { NotificationDelivery } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { formatISTDateTime } from "../../../../shared/utils/format";

const COLUMNS = [
  { key: "notificationId", header: "Notification ID" },
  {
    key: "grievanceRef",
    header: "Grievance ref",
    render: (n: NotificationDelivery) => n.grievanceRef ?? "—",
  },
  { key: "channel", header: "Channel" },
  { key: "purpose", header: "Purpose" },
  { key: "status", header: "Status" },
  { key: "mode", header: "Mode" },
  { key: "retryCount", header: "Retries" },
  {
    key: "attemptedAt",
    header: "Attempted",
    render: (n: NotificationDelivery) =>
      n.attemptedAt ? formatISTDateTime(n.attemptedAt) : "—",
  },
  {
    key: "deliveredAt",
    header: "Delivered",
    render: (n: NotificationDelivery) =>
      n.deliveredAt ? formatISTDateTime(n.deliveredAt) : "—",
  },
  {
    key: "sanitizedFailureReason",
    header: "Failure reason",
    render: (n: NotificationDelivery) => n.sanitizedFailureReason ?? "—",
  },
];

export function NotificationDeliveryTable({
  deliveries,
  loading,
}: {
  deliveries: NotificationDelivery[];
  loading: boolean;
}) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Provider acceptance is not guaranteed delivery. No phone numbers, email
        addresses or message content are shown.
      </p>
      <DataTable<NotificationDelivery>
        columns={COLUMNS}
        data={deliveries}
        loading={loading}
        error={null}
        emptyMessage="No notification delivery records available."
      />
    </div>
  );
}
