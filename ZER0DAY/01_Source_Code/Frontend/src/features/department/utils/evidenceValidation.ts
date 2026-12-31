import type { EvidenceMetadata, EvidenceStage } from "../api/contracts";

/** Provisional mock limits — backend validation of uploaded bytes remains authoritative. */
export const PROVISIONAL_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
export const PROVISIONAL_MAX_FILE_KB = 10 * 1024;

export interface EvidenceFileLike {
  name: string;
  sizeKb: number;
  type: string;
}

export interface EvidenceFileValidation {
  valid: boolean;
  errors: string[];
}

export function validateEvidenceFile(
  file: EvidenceFileLike,
): EvidenceFileValidation {
  const errors: string[] = [];
  if (!PROVISIONAL_IMAGE_TYPES.includes(file.type)) {
    errors.push(
      `Unsupported image type "${file.type || "unknown"}". Provisional demonstration formats: JPEG, PNG, WebP.`,
    );
  }
  if (file.sizeKb > PROVISIONAL_MAX_FILE_KB) {
    errors.push(
      `File exceeds the provisional 10 MB demonstration limit (${file.sizeKb} KB).`,
    );
  }
  return { valid: errors.length === 0, errors };
}

/** Officers submit BEFORE/AFTER only — citizen verification capture is read-only here. */
export function isOfficerEvidenceStage(stage: EvidenceStage): boolean {
  return stage === "BEFORE" || stage === "AFTER";
}

export function missingEvidenceMetadata(metadata: EvidenceMetadata): string[] {
  const missing: string[] = [];
  if (!metadata.deviceCapturedAt && !metadata.fileSelectedAt) {
    missing.push("capture timestamp");
  }
  if (!metadata.location) {
    missing.push("location metadata");
  } else if (metadata.location.permissionDenied) {
    missing.push("location permission was denied");
  }
  if (!metadata.serverReceiptAt) {
    missing.push("server receipt timestamp");
  }
  return missing;
}

/**
 * Uploaded files keep selection time separate from capture time; file capture
 * time stays unknown unless reliably supplied by the backend.
 */
export function describeCaptureTimestamp(metadata: EvidenceMetadata): {
  label: string;
  value: string;
} {
  if (metadata.captureSource === "CAMERA" && metadata.deviceCapturedAt) {
    return { label: "Device capture time", value: metadata.deviceCapturedAt };
  }
  if (metadata.captureSource === "FILE_UPLOAD") {
    return {
      label: "Original capture time",
      value:
        metadata.deviceCapturedAt ??
        "Unknown — file selection time is not a verified capture time",
    };
  }
  return { label: "Original capture time", value: "Unknown" };
}
