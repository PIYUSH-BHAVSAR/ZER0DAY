import React from "react";
import type {
  EvidenceStage,
  EvidenceSubmissionRequest,
} from "../../api/contracts";
import { isOfficerEvidenceStage } from "../../utils/evidenceValidation";
import { CameraCapture } from "./CameraCapture";
import { EvidenceFileUpload } from "./EvidenceFileUpload";
import type { SelectedEvidenceFile } from "./EvidenceFileUpload";
import { LocationCapture } from "./LocationCapture";
import { EvidencePreview } from "./EvidencePreview";
import { EvidenceUploadProgress } from "./EvidenceUploadProgress";
import {
  missingEvidenceMetadata,
  validateEvidenceFile,
} from "../../utils/evidenceValidation";
import { useEvidenceLocation } from "../../hooks/useEvidenceLocation";

type CaptureMode = "choose" | "camera" | "upload" | "preview";

interface EvidenceCaptureDialogProps {
  open: boolean;
  workOrderId: string;
  stage: EvidenceStage;
  pending: boolean;
  submissionError: string | null;
  onSubmit: (request: EvidenceSubmissionRequest) => void;
  onCancel: () => void;
}

export function EvidenceCaptureDialog({
  open,
  workOrderId,
  stage,
  pending,
  submissionError,
  onSubmit,
  onCancel,
}: EvidenceCaptureDialogProps) {
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const [mode, setMode] = React.useState<CaptureMode>("choose");
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null);
  const [deviceCapturedAt, setDeviceCapturedAt] = React.useState<
    string | undefined
  >(undefined);
  const [fileSelectedAt, setFileSelectedAt] = React.useState<
    string | undefined
  >(undefined);
  const [captureSource, setCaptureSource] = React.useState<
    "CAMERA" | "FILE_UPLOAD"
  >("CAMERA");
  const [fileName, setFileName] = React.useState("evidence.jpg");
  const [fileSizeKb, setFileSizeKb] = React.useState(0);
  const [fileType, setFileType] = React.useState("image/jpeg");
  const [fileErrors, setFileErrors] = React.useState<string[]>([]);
  const [note, setNote] = React.useState("");
  const [payloadKind, setPayloadKind] =
    React.useState<EvidenceSubmissionRequest["payloadKind"]>("valid");
  const {
    location,
    error: locationError,
    requesting,
    request: requestLocation,
    clear: clearLocation,
  } = useEvidenceLocation();

  React.useEffect(() => {
    if (open) {
      setMode("choose");
      setObjectUrl(null);
      setDeviceCapturedAt(undefined);
      setFileSelectedAt(undefined);
      setFileErrors([]);
      setNote("");
      dialogRef.current?.focus();
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onCancel]);

  React.useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  if (!open) return null;

  if (!isOfficerEvidenceStage(stage)) {
    return (
      <div role="dialog" aria-modal="true" style={{ padding: "1rem" }}>
        <p>Citizen verification evidence is read-only for officers.</p>
        <button type="button" onClick={onCancel}>
          Close
        </button>
      </div>
    );
  }

  const metadata = {
    stage,
    captureSource,
    uploaderRole: "DEPARTMENT_OFFICER" as const,
    uploaderRef: "Demo Officer",
    deviceCapturedAt,
    fileSelectedAt,
    gpsCapturedAt: location?.capturedAt,
    location: location ?? undefined,
    fileName,
    fileSizeKb,
    fileType,
    note: note || undefined,
  };

  const missing = mode === "preview" ? missingEvidenceMetadata(metadata) : [];

  function handleCameraCapture(url: string, capturedAt: string) {
    setObjectUrl(url);
    setDeviceCapturedAt(capturedAt);
    setCaptureSource("CAMERA");
    setFileName("camera-capture.jpg");
    setFileSizeKb(0);
    setFileType("image/jpeg");
    setMode("preview");
  }

  function handleFileSelect(file: SelectedEvidenceFile) {
    const validation = validateEvidenceFile(file);
    if (!validation.valid) {
      setFileErrors(validation.errors);
      return;
    }
    setFileErrors([]);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    setObjectUrl(file.objectUrl);
    setFileSelectedAt(file.fileSelectedAt);
    setDeviceCapturedAt(undefined);
    setCaptureSource("FILE_UPLOAD");
    setFileName(file.name);
    setFileSizeKb(file.sizeKb);
    setFileType(file.type);
    setMode("preview");
  }

  function handleSubmit() {
    if (!objectUrl) return;
    onSubmit({
      workOrderId,
      stage,
      captureSource,
      fileName,
      fileSizeKb,
      fileType,
      deviceCapturedAt,
      fileSelectedAt,
      location: location ?? undefined,
      note: note || undefined,
      payloadKind,
    });
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10000,
      }}
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="capture-dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--color-surface)",
          borderRadius: "0.5rem",
          padding: "1.5rem",
          maxWidth: "30rem",
          width: "90%",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <h2
          id="capture-dialog-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Capture {stage} evidence — {workOrderId}
        </h2>

        {mode === "choose" && (
          <div>
            <p
              style={{
                margin: "0 0 1rem",
                fontSize: "0.875rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Choose how to capture evidence. Camera requires HTTPS or localhost
              and explicit permission.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setMode("camera")}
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
                Use camera
              </button>
              <button
                type="button"
                onClick={() => setMode("upload")}
                style={{
                  padding: "0.5rem 0.875rem",
                  border: "1px solid var(--color-border)",
                  borderRadius: "0.375rem",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                Upload file
              </button>
              <button
                type="button"
                onClick={onCancel}
                style={{
                  padding: "0.5rem 0.875rem",
                  border: "1px solid var(--color-border)",
                  borderRadius: "0.375rem",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {mode === "camera" && (
          <CameraCapture
            onCapture={handleCameraCapture}
            onCancel={() => setMode("choose")}
          />
        )}

        {mode === "upload" && (
          <div>
            <EvidenceFileUpload
              selected={
                objectUrl
                  ? {
                      name: fileName,
                      sizeKb: fileSizeKb,
                      type: fileType,
                      objectUrl,
                      fileSelectedAt: fileSelectedAt ?? "",
                    }
                  : null
              }
              errors={fileErrors}
              onSelect={handleFileSelect}
              onRemove={() => {
                if (objectUrl) URL.revokeObjectURL(objectUrl);
                setObjectUrl(null);
              }}
            />
            {objectUrl && (
              <button
                type="button"
                onClick={() => setMode("preview")}
                style={{
                  marginTop: "0.75rem",
                  padding: "0.5rem 0.875rem",
                  border: "none",
                  borderRadius: "0.375rem",
                  background: "var(--color-primary)",
                  color: "#fff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Preview and submit
              </button>
            )}
            <button
              type="button"
              onClick={() => setMode("choose")}
              style={{
                marginTop: "0.75rem",
                marginLeft: "0.5rem",
                padding: "0.375rem 0.75rem",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                background: "transparent",
                cursor: "pointer",
                fontSize: "0.875rem",
              }}
            >
              Back
            </button>
          </div>
        )}

        {mode === "preview" && objectUrl && (
          <div>
            <div style={{ marginBottom: "1rem" }}>
              <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.875rem" }}>
                Location consent (optional)
              </h4>
              <LocationCapture
                location={location}
                requesting={requesting}
                error={locationError}
                onRequest={requestLocation}
                onClear={clearLocation}
              />
            </div>
            <div style={{ marginBottom: "0.75rem" }}>
              <label
                htmlFor="officer-note"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                }}
              >
                Officer note (optional)
              </label>
              <input
                id="officer-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.375rem 0.5rem",
                  border: "1px solid var(--color-border)",
                  borderRadius: "0.375rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div style={{ marginBottom: "0.75rem" }}>
              <label
                htmlFor="payload-kind"
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                }}
              >
                Demonstration payload kind (mock importer)
              </label>
              <select
                id="payload-kind"
                value={payloadKind}
                onChange={(e) =>
                  setPayloadKind(
                    e.target.value as EvidenceSubmissionRequest["payloadKind"],
                  )
                }
                style={{
                  padding: "0.375rem 0.5rem",
                  border: "1px solid var(--color-border)",
                  borderRadius: "0.375rem",
                }}
              >
                <option value="valid">Valid submission</option>
                <option value="invalid-format">
                  Invalid format (validation failure)
                </option>
                <option value="backend-failure">Backend failure</option>
              </select>
            </div>
            <EvidencePreview
              objectUrl={objectUrl}
              stage={stage}
              metadata={metadata}
              missingMetadata={missing}
              submitting={pending}
              onRetake={() => {
                if (objectUrl) URL.revokeObjectURL(objectUrl);
                setObjectUrl(null);
                setMode("choose");
              }}
              onCancel={onCancel}
              onSubmit={handleSubmit}
            />
            <EvidenceUploadProgress pending={pending} />
            {submissionError && (
              <p
                role="alert"
                style={{
                  margin: "0.75rem 0 0",
                  color: "var(--color-danger)",
                  fontSize: "0.875rem",
                }}
              >
                {submissionError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
