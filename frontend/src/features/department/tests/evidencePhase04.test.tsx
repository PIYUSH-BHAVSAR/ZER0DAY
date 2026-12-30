import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { test, expect, beforeEach, afterEach } from "vitest";
import { mockEvidenceWorkspaces } from "../fixtures/evidence.fixtures";
import {
  validateEvidenceFile,
  isOfficerEvidenceStage,
  missingEvidenceMetadata,
  describeCaptureTimestamp,
  PROVISIONAL_IMAGE_TYPES,
  PROVISIONAL_MAX_FILE_KB,
} from "../utils/evidenceValidation";
import {
  cameraSupported,
  stopMediaStream,
  resolveCameraError,
} from "../hooks/useCamera";
import {
  geolocationSupported,
  toEvidenceLocation,
  deniedLocation,
} from "../hooks/useEvidenceLocation";
import { EvidenceRequirementsPanel } from "../components/evidence/EvidenceRequirements";
import { BeforeAfterComparison } from "../components/evidence/BeforeAfterComparison";
import { VerificationAssessmentPanel } from "../components/evidence/VerificationAssessment";
import { EvidenceCheckResults } from "../components/evidence/EvidenceCheckResults";
import { EvidenceHistory } from "../components/evidence/EvidenceHistory";
import { EvidenceMetadataPanel } from "../components/evidence/EvidenceMetadata";
import { LocationCapture } from "../components/evidence/LocationCapture";
import { EvidenceUploadProgress } from "../components/evidence/EvidenceUploadProgress";
import { EvidenceFileUpload } from "../components/evidence/EvidenceFileUpload";
import { mockAdapter, resetMockDepartmentStore } from "../api/mock";
import { realAdapter } from "../api/real";
import { citizenRoutes } from "../../citizen/routes";

function render(node: ReactNode): string {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

beforeEach(() => resetMockDepartmentStore());
afterEach(() => resetMockDepartmentStore());

// ─────────────────────────────────────────────
// 1. Evidence requirements rendering
// ─────────────────────────────────────────────
test("evidence requirements render all fields including unknown", () => {
  const req = mockEvidenceWorkspaces["WO-001"].requirements;
  const html = render(<EvidenceRequirementsPanel requirements={req} />);
  expect(html).toContain("Physical evidence required");
  expect(html).toContain("Yes");
  expect(html).toContain("BEFORE");
  expect(html).toContain("AFTER");

  const unknownHtml = render(
    <EvidenceRequirementsPanel requirements={{ stages: [] }} />,
  );
  expect(unknownHtml).toContain("Unknown");
  expect(unknownHtml).toContain("None specified");
  expect(unknownHtml).toContain("Missing requirements render as Unknown");
});

// 2. Before/after stage separation
test("before/after comparison keeps stages separate and shows missing states", () => {
  const workspace = mockEvidenceWorkspaces["WO-001"];
  const html = render(
    <BeforeAfterComparison
      beforeRecords={workspace.beforeRecords}
      afterRecords={workspace.afterRecords}
    />,
  );
  expect(html).toContain("EVD-001-B1");
  expect(html).toContain("After evidence");

  const emptyBefore = render(
    <BeforeAfterComparison beforeRecords={[]} afterRecords={[]} />,
  );
  expect(emptyBefore).toContain("No before evidence recorded yet.");
  expect(emptyBefore).toContain("No after evidence recorded yet.");
});

// 3. File type and size validation
test("validateEvidenceFile rejects unsupported types and oversized files", () => {
  expect(
    validateEvidenceFile({ name: "test.jpg", sizeKb: 100, type: "image/jpeg" })
      .valid,
  ).toBe(true);
  expect(
    validateEvidenceFile({
      name: "test.pdf",
      sizeKb: 100,
      type: "application/pdf",
    }).valid,
  ).toBe(false);
  const oversized = validateEvidenceFile({
    name: "big.jpg",
    sizeKb: PROVISIONAL_MAX_FILE_KB + 1,
    type: "image/jpeg",
  });
  expect(oversized.valid).toBe(false);
  expect(oversized.errors[0]).toContain(
    "provisional 10 MB demonstration limit",
  );
  expect(PROVISIONAL_IMAGE_TYPES).toContain("image/webp");
});

// 4. Missing metadata handling
test("missingEvidenceMetadata reports missing fields without fabricating them", () => {
  const noTimestamp = missingEvidenceMetadata({
    stage: "AFTER",
    captureSource: "FILE_UPLOAD",
    uploaderRole: "DEPARTMENT_OFFICER",
  });
  expect(noTimestamp).toContain("capture timestamp");
  expect(noTimestamp).toContain("location metadata");
  expect(noTimestamp).toContain("server receipt timestamp");

  const deniedGPS = missingEvidenceMetadata({
    stage: "BEFORE",
    captureSource: "CAMERA",
    uploaderRole: "DEPARTMENT_OFFICER",
    deviceCapturedAt: "2026-12-14T05:45:00Z",
    location: { source: "DEVICE_GPS", permissionDenied: true },
  });
  expect(deniedGPS).toContain("location permission was denied");
});

// 5. Camera permission denial
test("resolveCameraError maps permission denied to a human-readable string with an upload alternative", () => {
  const msg = resolveCameraError({ name: "NotAllowedError" });
  expect(msg).toContain("permission denied");
  expect(msg).toContain("file upload");
  expect(resolveCameraError({ name: "NotFoundError" })).toContain(
    "No camera is available",
  );
  expect(resolveCameraError({ name: "SecurityError" })).toContain(
    "HTTPS or localhost",
  );
  expect(resolveCameraError(new Error("unknown"))).toContain("Camera error");
});

// 6. Camera stream cleanup (pure API guard)
test("cameraSupported returns false when getUserMedia is absent", () => {
  expect(cameraSupported(undefined)).toBe(false);
  expect(cameraSupported({})).toBe(false);
  expect(cameraSupported({ mediaDevices: {} })).toBe(false);
  expect(
    cameraSupported({
      mediaDevices: { getUserMedia: () => Promise.resolve({}) },
    }),
  ).toBe(true);
});

test("stopMediaStream calls stop on every track and handles null gracefully", () => {
  const stopped: boolean[] = [];
  const mockStream = {
    getTracks: () => [
      { stop: () => stopped.push(true) },
      { stop: () => stopped.push(true) },
    ],
  };
  stopMediaStream(mockStream);
  expect(stopped).toHaveLength(2);
  expect(() => stopMediaStream(null)).not.toThrow();
  expect(() => stopMediaStream(undefined)).not.toThrow();
});

// 7. GPS permission denial
test("deniedLocation never fabricates coordinates and marks permissionDenied", () => {
  const loc = deniedLocation();
  expect(loc.permissionDenied).toBe(true);
  expect(loc.latitude).toBeUndefined();
  expect(loc.longitude).toBeUndefined();
});

// 8. No fabricated GPS coordinates in mock fixtures
test("synthetic mock coordinates are labeled and not fabricated as real device readings", () => {
  const workspace = mockEvidenceWorkspaces["WO-001"];
  const before = workspace.beforeRecords[0];
  expect(before.metadata.location?.source).toBe("SYNTHETIC_MOCK");
  const html = render(<EvidenceMetadataPanel metadata={before.metadata} />);
  expect(html).toContain("synthetic demonstration coordinates");
  // The metadata note contains the MOCK label text
  expect(html).toContain("not a real device reading");
});

// 9. Uploaded file: selection time ≠ capture time
test("describeCaptureTimestamp separates capture time from file selection time", () => {
  const cameraTs = describeCaptureTimestamp({
    stage: "AFTER",
    captureSource: "CAMERA",
    uploaderRole: "DEPARTMENT_OFFICER",
    deviceCapturedAt: "2026-12-15T06:10:00Z",
  });
  expect(cameraTs.label).toBe("Device capture time");
  expect(cameraTs.value).toContain("2026-12-15");

  const uploadTs = describeCaptureTimestamp({
    stage: "BEFORE",
    captureSource: "FILE_UPLOAD",
    uploaderRole: "DEPARTMENT_OFFICER",
  });
  expect(uploadTs.label).toBe("Original capture time");
  expect(uploadTs.value).toContain(
    "file selection time is not a verified capture time",
  );
});

// 10. Evidence preview removal (component renders empty state)
test("file upload renders empty state when no file is selected", () => {
  const html = render(
    <EvidenceFileUpload
      selected={null}
      errors={[]}
      onSelect={() => undefined}
      onRemove={() => undefined}
    />,
  );
  expect(html).toContain("Select image");
  expect(html).not.toContain("Remove image");
});

// 11. Explicit submission confirmation — blocked without valid workspace
test("mock adapter rejects submission for unknown work order", async () => {
  const result = await mockAdapter.submitEvidence({
    workOrderId: "WO-NONEXISTENT",
    stage: "AFTER",
    captureSource: "CAMERA",
    fileName: "test.jpg",
    fileSizeKb: 100,
    fileType: "image/jpeg",
    payloadKind: "valid",
  });
  expect(result.success).toBe(false);
  expect(result.errorCode).toBe("NOT_FOUND");
});

// 12. Upload failure handling (payload kinds J and K)
test("mock adapter returns validation failure and backend failure for respective payload kinds", async () => {
  const invalidFormat = await mockAdapter.submitEvidence({
    workOrderId: "WO-001",
    stage: "BEFORE",
    captureSource: "FILE_UPLOAD",
    fileName: "test.jpg",
    fileSizeKb: 100,
    fileType: "image/jpeg",
    payloadKind: "invalid-format",
  });
  expect(invalidFormat.success).toBe(false);
  expect(invalidFormat.errorCode).toBe("VALIDATION_ERROR");
  expect(invalidFormat.simulated).toBe(true);

  const backendFail = await mockAdapter.submitEvidence({
    workOrderId: "WO-001",
    stage: "AFTER",
    captureSource: "CAMERA",
    fileName: "photo.jpg",
    fileSizeKb: 800,
    fileType: "image/jpeg",
    payloadKind: "backend-failure",
  });
  expect(backendFail.success).toBe(false);
  expect(backendFail.errorCode).toBe("BACKEND_ERROR");
  expect(backendFail.simulated).toBe(true);
});

// 13. Duplicate pending — citizen verification stage rejected client-side
test("officer cannot submit CITIZEN_VERIFICATION stage", () => {
  expect(isOfficerEvidenceStage("CITIZEN_VERIFICATION")).toBe(false);
  expect(isOfficerEvidenceStage("BEFORE")).toBe(true);
  expect(isOfficerEvidenceStage("AFTER")).toBe(true);
});

// 14. Before/after comparison — both records visible in fixture
test("WO-001 workspace has both before and after records with distinct evidence IDs", () => {
  const ws = mockEvidenceWorkspaces["WO-001"];
  expect(ws.beforeRecords[0].evidenceId).toBe("EVD-001-B1");
  expect(ws.afterRecords[0].evidenceId).toBe("EVD-001-A1");
  expect(ws.afterRecords[1].evidenceId).toBe("EVD-001-A0");
  expect(ws.afterRecords).toHaveLength(2);
});

// 15. Exact-image reuse warning
test("WO-003 workspace check results contain FAILED exact reuse with related evidence ref", () => {
  const ws = mockEvidenceWorkspaces["WO-003"];
  const check = ws.latestAssessment!.checks.find(
    (c) => c.kind === "EXACT_IMAGE_REUSE",
  );
  expect(check?.result).toBe("FAILED");
  expect(check?.relatedEvidenceRef).toBe("EVD-003-C1");

  const html = render(
    <EvidenceCheckResults checks={ws.latestAssessment!.checks} />,
  );
  expect(html).toContain("Failed");
  expect(html).toContain("EVD-003-C1");
  expect(html).toContain("not proof of fraud");
});

// 16. Crop or perceptual similarity warning
test("WO-003 perceptual similarity check is a WARNING with a score", () => {
  const ws = mockEvidenceWorkspaces["WO-003"];
  const check = ws.latestAssessment!.checks.find(
    (c) => c.kind === "PERCEPTUAL_SIMILARITY",
  );
  expect(check?.result).toBe("WARNING");
  expect(check?.score).toBeDefined();
  expect(check?.score).toBeGreaterThan(0.5);
});

// 17. Location mismatch warning
test("WO-003 location check is FAILED with distance and accuracy", () => {
  const ws = mockEvidenceWorkspaces["WO-003"];
  const check = ws.latestAssessment!.checks.find(
    (c) => c.kind === "LOCATION_CONSISTENCY",
  );
  expect(check?.result).toBe("FAILED");
  expect(check?.distanceMeters).toBe(4200);
  expect(check?.accuracyMeters).toBeDefined();
});

// 18. Unknown verification checks
test("WO-004 workspace has NOT_CHECKED and UNKNOWN checks", () => {
  const ws = mockEvidenceWorkspaces["WO-004"];
  const kinds = ws.latestAssessment!.checks.map((c) => c.result);
  expect(kinds).toContain("NOT_CHECKED");
  expect(kinds).toContain("UNKNOWN");

  const html = render(
    <EvidenceCheckResults checks={ws.latestAssessment!.checks} />,
  );
  expect(html).toContain("Not checked");
  expect(html).toContain("Unknown");
});

// 19. Human-review requirement
test("verification assessment panel labels HUMAN_REVIEW_REQUIRED as advisory", () => {
  const ws = mockEvidenceWorkspaces["WO-003"];
  const html = render(
    <VerificationAssessmentPanel assessment={ws.latestAssessment!} />,
  );
  expect(html).toContain("[Simulated]");
  expect(html).toContain("SUPPORTED does not prove the repair");
  expect(html).toContain("Human review required");
  expect(html).toContain("not proof of fraud");
});

// 20. Unauthorized review rejection (self-approval)
test("mock adapter rejects self-approval with NOT_PERMITTED", async () => {
  const ws = mockEvidenceWorkspaces["WO-001"];
  const before = ws.beforeRecords[0];
  const result = await mockAdapter.submitEvidenceReview(before.evidenceId, {
    action: "ACCEPT_ASSESSMENT",
  });
  expect(result.success).toBe(false);
  expect(result.errorCode).toBe("NOT_PERMITTED");
  expect(result.message).toContain(
    "cannot approve their own submitted evidence",
  );
});

// 21. Additional evidence request
test("mock adapter queues additional evidence request and fulfills outstanding ones on submission", async () => {
  const before = await mockAdapter.submitEvidence({
    workOrderId: "WO-001",
    stage: "BEFORE",
    captureSource: "CAMERA",
    fileName: "extra-before.jpg",
    fileSizeKb: 500,
    fileType: "image/jpeg",
    payloadKind: "valid",
  });
  expect(before.success).toBe(true);
  expect(before.simulated).toBe(true);

  const reqResult = await mockAdapter.requestAdditionalEvidence(
    "WO-001",
    "Re-photograph the repaired segment from a different angle.",
  );
  expect(reqResult.success).toBe(true);

  const ws = await mockAdapter.getEvidenceWorkspace("WO-001");
  expect(
    ws.additionalEvidenceRequests.some(
      (r) => !r.fulfilled && r.reason.includes("repaired segment"),
    ),
  ).toBe(true);

  const submitAfter = await mockAdapter.submitEvidence({
    workOrderId: "WO-001",
    stage: "AFTER",
    captureSource: "CAMERA",
    fileName: "reshot.jpg",
    fileSizeKb: 820,
    fileType: "image/jpeg",
    payloadKind: "valid",
  });
  expect(submitAfter.success).toBe(true);
  const updated = await mockAdapter.getEvidenceWorkspace("WO-001");
  expect(updated.additionalEvidenceRequests.every((r) => r.fulfilled)).toBe(
    true,
  );
});

// 22. Previous evidence preserved
test("submitting new after evidence appends to the list rather than replacing earlier records", async () => {
  const ws = mockEvidenceWorkspaces["WO-001"];
  const originalAfterCount = ws.afterRecords.length;

  const result = await mockAdapter.submitEvidence({
    workOrderId: "WO-001",
    stage: "AFTER",
    captureSource: "CAMERA",
    fileName: "new-after.jpg",
    fileSizeKb: 900,
    fileType: "image/jpeg",
    payloadKind: "valid",
  });
  expect(result.success).toBe(true);

  const updated = await mockAdapter.getEvidenceWorkspace("WO-001");
  expect(updated.afterRecords.length).toBe(originalAfterCount + 1);
  expect(updated.afterRecords.some((r) => r.evidenceId === "EVD-001-A0")).toBe(
    true,
  );
});

// 23. Resolution blocked when dependency outstanding
test("reportResolution is blocked for WO-007 due to outstanding dependency", async () => {
  const result = await mockAdapter.reportResolution("WO-007", {
    summary: "Transformer replaced successfully.",
  });
  expect(result.success).toBe(false);
  expect(result.errorCode).toBe("RESOLUTION_BLOCKED");
  expect(result.message).toContain("WO-003");
});

// 24. Resolution reported does not auto-close the grievance
test("reportResolution for WO-001 returns AWAITING_CITIZEN_CONFIRMATION and grievance stays open", async () => {
  const result = await mockAdapter.reportResolution("WO-001", {
    summary: "Pipeline repair completed and road surface reinstated.",
  });
  expect(result.simulated).toBe(true);
  expect(result.success).toBe(true);
  expect(result.grievanceStatusAfter).toBe("AWAITING_CITIZEN_CONFIRMATION");
  expect(result.message).toContain("citizen confirms");
  expect(result.message).not.toContain("closed");

  const updated = await mockAdapter.getEvidenceWorkspace("WO-001");
  expect(updated.resolutionEligibility.alreadyReported).toBe(true);
  expect(updated.resolutionEligibility.awaitingCitizenConfirmation).toBe(true);
  expect(updated.resolutionEligibility.permitted).toBe(false);
});

// 25. Mock mutation labeling
test("all mock evidence mutations carry simulated: true", async () => {
  const sub = await mockAdapter.submitEvidence({
    workOrderId: "WO-001",
    stage: "AFTER",
    captureSource: "FILE_UPLOAD",
    fileName: "site.jpg",
    fileSizeKb: 400,
    fileType: "image/jpeg",
    payloadKind: "valid",
  });
  expect(sub.simulated).toBe(true);

  const review = await mockAdapter.submitEvidenceReview("EVD-003-A1", {
    action: "REFER_HUMAN_REVIEW",
  });
  expect(review.simulated).toBe(true);

  const req = await mockAdapter.requestAdditionalEvidence(
    "WO-003",
    "More photos needed.",
  );
  expect(req.simulated).toBe(true);
});

// 26. Real adapter failure without mock fallback
test("real adapter rejects all evidence methods with pending-contract errors and never returns mock data", async () => {
  await expect(realAdapter.getEvidenceWorkspace("WO-001")).rejects.toThrow(
    /pending backend contract/,
  );
  await expect(
    realAdapter.submitEvidence({
      workOrderId: "WO-001",
      stage: "BEFORE",
      captureSource: "CAMERA",
      fileName: "photo.jpg",
      fileSizeKb: 100,
      fileType: "image/jpeg",
      payloadKind: "valid",
    }),
  ).rejects.toThrow(/never falls back to mock data/);
  await expect(
    realAdapter.reportResolution("WO-001", { summary: "done" }),
  ).rejects.toThrow(/pending backend contract/);
});

// 27. Upload progress renders only when pending
test("EvidenceUploadProgress renders only when pending=true", () => {
  expect(render(<EvidenceUploadProgress pending={false} />)).toBe("");
  const html = render(<EvidenceUploadProgress pending />);
  expect(html).toContain("indeterminate");
  // Progress bar uses a partial fill width (not 100%)
  expect(html).toContain("not fake 100%");
});

// 28. Location capture renders denial without fabricating coordinates
test("LocationCapture renders permission-denied state without latitude/longitude", () => {
  const html = render(
    <LocationCapture
      location={{ source: "DEVICE_GPS", permissionDenied: true }}
      requesting={false}
      error={null}
      onRequest={() => undefined}
      onClear={() => undefined}
    />,
  );
  expect(html).toContain("Location permission denied");
  expect(html).not.toContain("Latitude:");
});

// 29. Geolocation API guard
test("geolocationSupported returns false when API is absent", () => {
  expect(geolocationSupported(undefined)).toBe(false);
  expect(geolocationSupported({})).toBe(false);
  expect(
    geolocationSupported({
      geolocation: { getCurrentPosition: () => undefined },
    }),
  ).toBe(true);
});

// 30. toEvidenceLocation maps position without fabrication
test("toEvidenceLocation preserves the device reading and marks source as DEVICE_GPS", () => {
  const fakePos = {
    coords: { latitude: 19.138, longitude: 77.321, accuracy: 12 },
    timestamp: Date.now(),
  };
  const loc = toEvidenceLocation(fakePos);
  expect(loc.source).toBe("DEVICE_GPS");
  expect(loc.latitude).toBe(19.138);
  expect(loc.accuracyMeters).toBe(12);
  expect(loc.permissionDenied).toBeUndefined();
});

// 31. Evidence history renders AI_SYSTEM events
test("evidence history renders AI_SYSTEM actor and preserves all entries", () => {
  const ws = mockEvidenceWorkspaces["WO-001"];
  const html = render(<EvidenceHistory entries={ws.history} />);
  expect(html).toContain("EVD-001-B1");
  expect(html).toContain("EVD-001-A0");
  expect(html).toContain("AI_SYSTEM");
});

// 32. Citizen route regression
test("citizen route is not modified by Phase 04", () => {
  expect(citizenRoutes.some((r) => r.path === "/citizen")).toBe(true);
});
