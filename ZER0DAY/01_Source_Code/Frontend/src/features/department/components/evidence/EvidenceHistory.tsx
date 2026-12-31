import type { EvidenceHistoryEntry } from "../../api/contracts";
import { EventTimeline } from "../../../../shared/components/dashboard/common/EventTimeline";
import type { TimelineEvent } from "../../../../shared/components/dashboard/common/EventTimeline";

export function EvidenceHistory({
  entries,
}: {
  entries: EvidenceHistoryEntry[];
}) {
  if (entries.length === 0) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.875rem",
          color: "var(--color-text-secondary)",
        }}
      >
        No evidence history recorded yet.
      </p>
    );
  }

  const events: TimelineEvent[] = entries.map((entry) => ({
    id: entry.evidenceRef,
    title: `${entry.stage} evidence — ${entry.evidenceRef}`,
    actor:
      entry.uploaderRole === "AI_SYSTEM"
        ? "AI_SYSTEM"
        : entry.uploaderRole.replace(/_/g, " "),
    timestamp: entry.submittedAt ?? "1970-01-01T00:00:00Z",
    description: [
      `Verification: ${entry.verificationState}`,
      entry.previousAssessmentState
        ? `Previous assessment: ${entry.previousAssessmentState}`
        : "",
      entry.humanReviewOutcome ?? "",
      entry.auditNote ?? "",
    ]
      .filter(Boolean)
      .join(" · "),
  }));

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Earlier evidence records are preserved and never replaced. AI_SYSTEM
        events are distinguished from human actions.
      </p>
      <EventTimeline events={events} />
    </div>
  );
}
