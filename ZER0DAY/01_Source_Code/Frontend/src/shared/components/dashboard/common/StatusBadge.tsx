interface StatusBadgeProps {
  type: "work-order" | "grievance";
  status: string;
}

interface BadgeStyle {
  background: string;
  color: string;
  label: string;
}

const WORK_ORDER_STYLES: Record<string, BadgeStyle> = {
  READY: { background: "#DCFCE7", color: "#166534", label: "READY" },
  BLOCKED: { background: "#FEE2E2", color: "#991B1B", label: "BLOCKED" },
  IN_PROGRESS: {
    background: "#DBEAFE",
    color: "#1E40AF",
    label: "IN PROGRESS",
  },
  EVIDENCE_REVIEW: {
    background: "#FEF3C7",
    color: "#92400E",
    label: "EVIDENCE REVIEW",
  },
  COMPLETED: { background: "#F1F5F9", color: "#475569", label: "COMPLETED" },
};

const GRIEVANCE_STYLES: Record<string, BadgeStyle> = {
  REGISTERED: { background: "#F1F5F9", color: "#475569", label: "REGISTERED" },
  ASSIGNED: { background: "#DBEAFE", color: "#1E40AF", label: "ASSIGNED" },
  HUMAN_REVIEW: {
    background: "#FEF3C7",
    color: "#92400E",
    label: "HUMAN REVIEW",
  },
  IN_PROGRESS: {
    background: "#DBEAFE",
    color: "#1E40AF",
    label: "IN PROGRESS",
  },
  EVIDENCE_REVIEW: {
    background: "#FEF3C7",
    color: "#92400E",
    label: "EVIDENCE REVIEW",
  },
  RESOLUTION_REPORTED: {
    background: "#DCFCE7",
    color: "#166534",
    label: "RESOLUTION REPORTED",
  },
  AWAITING_CITIZEN_CONFIRMATION: {
    background: "#FEF3C7",
    color: "#92400E",
    label: "AWAITING CONFIRMATION",
  },
  REOPENED: { background: "#FED7AA", color: "#9A3412", label: "REOPENED" },
  ESCALATED: { background: "#FEE2E2", color: "#991B1B", label: "ESCALATED" },
  CLOSED: { background: "#F1F5F9", color: "#475569", label: "CLOSED" },
};

const UNKNOWN_STYLE: BadgeStyle = {
  background: "#F1F5F9",
  color: "#64748B",
  label: "UNKNOWN",
};

export function StatusBadge({ type, status }: StatusBadgeProps) {
  const map = type === "work-order" ? WORK_ORDER_STYLES : GRIEVANCE_STYLES;
  const style = map[status] ?? UNKNOWN_STYLE;

  return (
    <span
      style={{
        display: "inline-block",
        padding: "0.2rem 0.5rem",
        borderRadius: "9999px",
        fontSize: "0.7rem",
        fontWeight: 600,
        background: style.background,
        color: style.color,
        whiteSpace: "nowrap",
      }}
    >
      {style.label}
    </span>
  );
}
