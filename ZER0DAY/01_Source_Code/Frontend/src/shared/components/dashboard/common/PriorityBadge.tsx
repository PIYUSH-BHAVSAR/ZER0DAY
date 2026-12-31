interface PriorityBadgeProps {
  priority: string | undefined;
}

interface BadgeStyle {
  background: string;
  color: string;
}

const PRIORITY_STYLES: Record<string, BadgeStyle> = {
  URGENT: { background: "#FEE2E2", color: "#991B1B" },
  HIGH: { background: "#FED7AA", color: "#9A3412" },
  MEDIUM: { background: "#FEF9C3", color: "#713F12" },
  LOW: { background: "#DCFCE7", color: "#166534" },
};

const NEUTRAL: BadgeStyle = { background: "#F1F5F9", color: "#475569" };

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const key = priority ?? "";
  const style = PRIORITY_STYLES[key] ?? NEUTRAL;
  const label = key || "—";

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
      {label}
    </span>
  );
}
