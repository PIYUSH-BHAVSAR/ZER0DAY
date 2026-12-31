import type { PolicyValidationResult } from "../../api/contracts";

export function ValidationResultView({
  result,
}: {
  result: PolicyValidationResult | null;
}) {
  if (!result) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.875rem",
          color: "var(--color-text-secondary)",
        }}
      >
        No validation has been run for the selected file yet.
      </p>
    );
  }
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontWeight: 700,
          color: result.valid ? "var(--color-success)" : "var(--color-danger)",
        }}
      >
        {result.valid
          ? "Validation succeeded — the update can be previewed and explicitly applied."
          : "Validation failed — the active policy is preserved and this update cannot be applied."}
      </p>
      <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}>
        <li>Proposed version: {result.proposedVersion ?? "—"}</li>
        <li>Checksum: {result.checksum ?? "—"}</li>
        <li>Preview reference: {result.previewReference ?? "—"}</li>
      </ul>
      {result.errors.length > 0 && (
        <>
          <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
            Schema errors
          </h4>
          <ul
            style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}
          >
            {result.errors.map((error) => (
              <li key={error.code + error.message}>
                <strong>{error.code.replace(/_/g, " ")}:</strong>{" "}
                {error.message}
                {error.categoryId ? ` (category ${error.categoryId})` : ""}
              </li>
            ))}
          </ul>
        </>
      )}
      {result.warnings.length > 0 && (
        <>
          <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
            Warnings
          </h4>
          <ul
            style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}
          >
            {result.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
