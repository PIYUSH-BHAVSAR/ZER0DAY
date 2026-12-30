import React from "react";
import type {
  ActionResult,
  DepartmentDirectoryItem,
} from "../../api/contracts";

interface TransferDialogProps {
  open: boolean;
  currentDepartment: string;
  departments: DepartmentDirectoryItem[];
  pending: boolean;
  result: ActionResult | null;
  onSubmit: (
    destinationDepartmentId: string,
    reason: string,
    note: string,
  ) => void;
  onCancel: () => void;
}

const LABEL_STYLE = {
  display: "block",
  fontSize: "0.75rem",
  fontWeight: 600,
  color: "var(--color-text-secondary)",
  marginBottom: "0.25rem",
} as const;

const INPUT_STYLE = {
  width: "100%",
  padding: "0.375rem 0.5rem",
  border: "1px solid var(--color-border)",
  borderRadius: "0.375rem",
  fontSize: "0.875rem",
  marginBottom: "0.75rem",
  boxSizing: "border-box",
} as const;

export function TransferDialog({
  open,
  currentDepartment,
  departments,
  pending,
  result,
  onSubmit,
  onCancel,
}: TransferDialogProps) {
  const [destination, setDestination] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [note, setNote] = React.useState("");
  const dialogRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) {
      setDestination("");
      setReason("");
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

  if (!open) return null;

  const eligible = departments.filter(
    (d) => d.departmentName !== currentDepartment,
  );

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
        aria-labelledby="transfer-dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--color-surface)",
          borderRadius: "0.5rem",
          padding: "1.5rem",
          maxWidth: "26rem",
          width: "90%",
        }}
      >
        <h2
          id="transfer-dialog-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Transfer work order
        </h2>
        <p
          style={{
            margin: "0 0 1rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Current department: <strong>{currentDepartment}</strong>. Simulated
          request — transfers are authorized by the backend, including loop
          detection.
        </p>
        <label htmlFor="transfer-destination" style={LABEL_STYLE}>
          Destination department
        </label>
        <select
          id="transfer-destination"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          style={INPUT_STYLE}
        >
          <option value="">Select a department…</option>
          {eligible.map((d) => (
            <option key={d.departmentId} value={d.departmentId}>
              {d.departmentName}
            </option>
          ))}
        </select>
        <label htmlFor="transfer-reason" style={LABEL_STYLE}>
          Transfer reason (required)
        </label>
        <input
          id="transfer-reason"
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          style={INPUT_STYLE}
        />
        <label htmlFor="transfer-note" style={LABEL_STYLE}>
          Supporting note (optional)
        </label>
        <input
          id="transfer-note"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={INPUT_STYLE}
        />
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            justifyContent: "flex-end",
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: "0.5rem 1rem", cursor: "pointer" }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onSubmit(destination, reason, note)}
            style={{
              padding: "0.5rem 1rem",
              cursor: "pointer",
              background: "var(--color-primary)",
              color: "#fff",
              border: "none",
              borderRadius: "0.375rem",
              fontWeight: 600,
            }}
          >
            {pending ? "Submitting…" : "Request transfer"}
          </button>
        </div>
        {result && (
          <p
            role="status"
            style={{
              margin: "1rem 0 0",
              fontSize: "0.875rem",
              fontWeight: 600,
              color: result.success
                ? "var(--color-success)"
                : "var(--color-danger)",
            }}
          >
            {result.simulated ? "[Simulated] " : ""}
            {result.message}
            {result.errorCode ? ` (code: ${result.errorCode})` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
