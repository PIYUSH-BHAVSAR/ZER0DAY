import React from "react";
import { departmentApi } from "../../api/index";
import type {
  EvidenceRecord,
  EvidenceStage,
  EvidenceSubmissionRequest,
} from "../../api/contracts";
import { useWorkOrderEvidence } from "../../hooks/useWorkOrderEvidence";
import { SectionCard } from "../../../../shared/components/dashboard/common/SectionCard";
import { LoadingState } from "../../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../../shared/components/dashboard/common/ErrorState";
import { DemoModeBanner } from "../../../../shared/components/dashboard/common/DemoModeBanner";
import { EvidenceRequirementsPanel } from "./EvidenceRequirements";
import { BeforeAfterComparison } from "./BeforeAfterComparison";
import { VerificationAssessmentPanel } from "./VerificationAssessment";
import { EvidenceHistory } from "./EvidenceHistory";
import { EvidenceCaptureDialog } from "./EvidenceCaptureDialog";
import { EvidenceReviewDialog } from "./EvidenceReviewDialog";
import { ReportResolutionDialog } from "./ReportResolutionDialog";

interface EvidenceWorkspaceProps {
  workOrderId: string;
  allowedActions: string[];
}

export function EvidenceWorkspace({
  workOrderId,
  allowedActions,
}: EvidenceWorkspaceProps) {
  const { data, loading, error, refetch } = useWorkOrderEvidence(workOrderId);
  const [captureStage, setCaptureStage] = React.useState<EvidenceStage | null>(
    null,
  );
  const [captureError, setCaptureError] = React.useState<string | null>(null);
  const [capturePending, setCapturePending] = React.useState(false);
  const [reviewRecord, setReviewRecord] = React.useState<EvidenceRecord | null>(
    null,
  );
  const [reviewResult, setReviewResult] = React.useState<{
    simulated: boolean;
    success: boolean;
    message: string;
    errorCode?: string;
  } | null>(null);
  const [reviewPending, setReviewPending] = React.useState(false);
  const [resolutionOpen, setResolutionOpen] = React.useState(false);
  const [resolutionResult, setResolutionResult] = React.useState<{
    simulated: boolean;
    success: boolean;
    message: string;
    reportedAt?: string;
    grievanceStatusAfter?: string;
  } | null>(null);
  const [resolutionPending, setResolutionPending] = React.useState(false);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const canSubmitEvidence = allowedActions.includes("SUBMIT_EVIDENCE");

  async function handleSubmit(request: EvidenceSubmissionRequest) {
    setCapturePending(true);
    setCaptureError(null);
    try {
      const result = await departmentApi.submitEvidence(request);
      if (result.success) {
        setCaptureStage(null);
        refetch();
      } else {
        setCaptureError(
          `${result.simulated ? "[Simulated] " : ""}${result.message}${result.errorCode ? ` (${result.errorCode})` : ""}`,
        );
      }
    } catch (err: unknown) {
      setCaptureError(
        err instanceof Error ? err.message : "Unexpected submission failure",
      );
    } finally {
      setCapturePending(false);
    }
  }

  async function handleReviewSubmit(request: {
    action: string;
    reason?: string;
  }) {
    if (!reviewRecord) return;
    setReviewPending(true);
    setReviewResult(null);
    try {
      const result = await departmentApi.submitEvidenceReview(
        reviewRecord.evidenceId,
        { action: request.action as never, reason: request.reason },
      );
      setReviewResult(result);
      if (result.success) {
        setReviewRecord(null);
        refetch();
      }
    } catch (err: unknown) {
      setReviewResult({
        simulated: true,
        success: false,
        message:
          err instanceof Error ? err.message : "Review submission failed",
      });
    } finally {
      setReviewPending(false);
    }
  }

  async function handleResolution(summary: string) {
    setResolutionPending(true);
    setResolutionResult(null);
    try {
      const result = await departmentApi.reportResolution(workOrderId, {
        summary,
      });
      setResolutionResult(result);
      if (result.success) {
        setResolutionOpen(false);
        refetch();
      }
    } catch (err: unknown) {
      setResolutionResult({
        simulated: true,
        success: false,
        message:
          err instanceof Error ? err.message : "Resolution reporting failed",
      });
    } finally {
      setResolutionPending(false);
    }
  }

  const allRecords = [
    ...data.beforeRecords,
    ...data.afterRecords,
    ...data.citizenRecords,
  ];

  return (
    <div>
      <DemoModeBanner />

      <SectionCard title="Evidence requirements (backend-provided)">
        <EvidenceRequirementsPanel requirements={data.requirements} />
      </SectionCard>

      {canSubmitEvidence && (
        <SectionCard title="Capture and submit evidence">
          <p
            style={{
              margin: "0 0 0.75rem",
              fontSize: "0.75rem",
              color: "var(--color-text-secondary)",
            }}
          >
            Officers may submit BEFORE or AFTER evidence only. Camera requires
            HTTPS or localhost. Missing metadata does not block submission — the
            backend accepts evidence for review. No image bytes or GPS are
            stored in the browser.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            {(["BEFORE", "AFTER"] as EvidenceStage[]).map((stage) => (
              <button
                key={stage}
                type="button"
                onClick={() => {
                  setCaptureError(null);
                  setCaptureStage(stage);
                }}
                style={{
                  padding: "0.5rem 0.875rem",
                  border: "none",
                  borderRadius: "0.375rem",
                  background: "var(--color-primary)",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Capture {stage} evidence
              </button>
            ))}
          </div>
          {captureError && (
            <p
              role="alert"
              style={{
                margin: "0.75rem 0 0",
                color: "var(--color-danger)",
                fontSize: "0.875rem",
              }}
            >
              {captureError}
            </p>
          )}
        </SectionCard>
      )}

      {data.additionalEvidenceRequests.length > 0 && (
        <SectionCard title="Additional evidence requests">
          <ul
            style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}
          >
            {data.additionalEvidenceRequests.map((req) => (
              <li key={req.requestId}>
                {req.reason} — requested by {req.requestedBy ?? "unknown"} ·{" "}
                {req.fulfilled ? "Fulfilled" : "Pending"}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <SectionCard title="Before / after comparison">
        <BeforeAfterComparison
          beforeRecords={data.beforeRecords}
          afterRecords={data.afterRecords}
        />
      </SectionCard>

      {data.latestAssessment && (
        <SectionCard title="Verification Agent assessment (simulated)">
          <VerificationAssessmentPanel assessment={data.latestAssessment} />
          {allRecords.length > 0 && (
            <div style={{ marginTop: "1rem" }}>
              <label
                htmlFor="review-record-select"
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  display: "block",
                  marginBottom: "0.25rem",
                }}
              >
                Review a specific evidence record:
              </label>
              <select
                id="review-record-select"
                onChange={(e) => {
                  const id = e.target.value;
                  const record =
                    allRecords.find((r) => r.evidenceId === id) ?? null;
                  setReviewRecord(record);
                  setReviewResult(null);
                }}
                defaultValue=""
                style={{
                  padding: "0.375rem 0.5rem",
                  border: "1px solid var(--color-border)",
                  borderRadius: "0.375rem",
                }}
              >
                <option value="">Select evidence record…</option>
                {allRecords.map((r) => (
                  <option key={r.evidenceId} value={r.evidenceId}>
                    {r.evidenceId} ({r.metadata.stage})
                  </option>
                ))}
              </select>
            </div>
          )}
        </SectionCard>
      )}

      <SectionCard title="Evidence history">
        <EvidenceHistory entries={data.history} />
      </SectionCard>

      <SectionCard title="Citizen evidence (read-only)">
        {data.citizenRecords.length === 0 ? (
          <p
            style={{
              margin: 0,
              fontSize: "0.875rem",
              color: "var(--color-text-secondary)",
            }}
          >
            No citizen-submitted evidence for this work order.
          </p>
        ) : (
          <ul
            style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}
          >
            {data.citizenRecords.map((r) => (
              <li key={r.evidenceId}>
                {r.evidenceId} — {r.metadata.stage} — read-only for officers
                (Arjan owns citizen capture)
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Report resolution">
        <p
          style={{
            margin: "0 0 0.75rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Reporting resolution does not close the grievance — citizen
          confirmation and backend policy gates remain authoritative.
        </p>
        <button
          type="button"
          onClick={() => {
            setResolutionResult(null);
            setResolutionOpen(true);
          }}
          style={{
            padding: "0.5rem 0.875rem",
            border: "1px solid var(--color-primary)",
            color: "var(--color-primary)",
            background: "transparent",
            borderRadius: "0.375rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Review eligibility and report
        </button>
      </SectionCard>

      <EvidenceCaptureDialog
        open={captureStage !== null}
        workOrderId={workOrderId}
        stage={captureStage ?? "BEFORE"}
        pending={capturePending}
        submissionError={captureError}
        onSubmit={(request) => void handleSubmit(request)}
        onCancel={() => setCaptureStage(null)}
      />

      <EvidenceReviewDialog
        open={reviewRecord !== null}
        record={reviewRecord}
        pending={reviewPending}
        result={reviewResult}
        onSubmit={(request) => void handleReviewSubmit(request)}
        onCancel={() => setReviewRecord(null)}
      />

      <ReportResolutionDialog
        open={resolutionOpen}
        workspace={data}
        pending={resolutionPending}
        result={resolutionResult}
        onSubmit={(summary) => void handleResolution(summary)}
        onCancel={() => setResolutionOpen(false)}
      />
    </div>
  );
}
