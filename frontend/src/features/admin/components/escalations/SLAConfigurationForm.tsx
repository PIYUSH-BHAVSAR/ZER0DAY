import React from "react";
import type { ActionResult, SLAConfiguration } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

const INPUT_STYLE = {
  width: "100%",
  padding: "0.375rem 0.5rem",
  border: "1px solid var(--color-border)",
  borderRadius: "0.375rem",
  fontSize: "0.875rem",
  boxSizing: "border-box",
  marginBottom: "0.75rem",
} as const;

export function SLAConfigurationForm({
  configurations,
  onUpdate,
  pending,
  lastResult,
}: {
  configurations: SLAConfiguration[];
  onUpdate: (
    scope: string,
    values: { initial: number; supervisor: number; senior: number },
  ) => void;
  pending: boolean;
  lastResult: ActionResult | null;
}) {
  const [scope, setScope] = React.useState(
    configurations[0]?.categoryOrScope ?? "",
  );
  const selected =
    configurations.find((c) => c.categoryOrScope === scope) ??
    configurations[0];
  const [initial, setInitial] = React.useState("");
  const [supervisor, setSupervisor] = React.useState("");
  const [senior, setSenior] = React.useState("");
  const [localError, setLocalError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (selected) {
      setInitial(String(selected.initialSlaDays));
      setSupervisor(String(selected.supervisorEscalationDays));
      setSenior(String(selected.seniorOfficerEscalationDays));
      setLocalError(null);
    }
  }, [selected]);

  function submit() {
    const values = {
      initial: Number(initial),
      supervisor: Number(supervisor),
      senior: Number(senior),
    };
    if (
      !Number.isFinite(values.initial) ||
      !Number.isFinite(values.supervisor) ||
      !Number.isFinite(values.senior) ||
      values.initial <= 0 ||
      values.supervisor <= 0 ||
      values.senior <= 0
    ) {
      setLocalError("All durations must be positive numbers.");
      return;
    }
    setLocalError(null);
    onUpdate(selected.categoryOrScope, values);
  }

  if (!selected) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.875rem",
          color: "var(--color-text-secondary)",
        }}
      >
        No SLA configuration is available for this scope.
      </p>
    );
  }

  return (
    <div>
      <label
        htmlFor="sla-scope"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          marginBottom: "0.25rem",
        }}
      >
        Category or scope
      </label>
      <select
        id="sla-scope"
        value={scope}
        onChange={(e) => setScope(e.target.value)}
        style={{ ...INPUT_STYLE, width: "auto", display: "block" }}
      >
        {configurations.map((config) => (
          <option key={config.categoryOrScope} value={config.categoryOrScope}>
            {config.categoryOrScope}
          </option>
        ))}
      </select>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Current: initial SLA {selected.initialSlaDays} {selected.unit} ·
        supervisor escalation +{selected.supervisorEscalationDays}{" "}
        {selected.unit} · senior officer escalation +
        {selected.seniorOfficerEscalationDays} {selected.unit} · effective{" "}
        {selected.effectiveAt
          ? formatISTDateTime(selected.effectiveAt)
          : "unknown"}{" "}
        · policy {selected.policyVersion} · last updated by{" "}
        {selected.lastUpdatedActor ?? "unknown"}
      </p>
      <label
        htmlFor="sla-initial"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          marginBottom: "0.25rem",
        }}
      >
        Initial SLA duration (days)
      </label>
      <input
        id="sla-initial"
        type="number"
        min={1}
        value={initial}
        onChange={(e) => setInitial(e.target.value)}
        style={INPUT_STYLE}
      />
      <label
        htmlFor="sla-supervisor"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          marginBottom: "0.25rem",
        }}
      >
        Supervisor escalation duration (days)
      </label>
      <input
        id="sla-supervisor"
        type="number"
        min={1}
        value={supervisor}
        onChange={(e) => setSupervisor(e.target.value)}
        style={INPUT_STYLE}
      />
      <label
        htmlFor="sla-senior"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          marginBottom: "0.25rem",
        }}
      >
        Senior officer escalation duration (days)
      </label>
      <input
        id="sla-senior"
        type="number"
        min={1}
        value={senior}
        onChange={(e) => setSenior(e.target.value)}
        style={INPUT_STYLE}
      />
      {localError && (
        <p
          role="alert"
          style={{
            margin: "0 0 0.75rem",
            color: "var(--color-danger)",
            fontSize: "0.875rem",
          }}
        >
          {localError}
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={submit}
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
        {pending
          ? "Submitting…"
          : "Update configuration (confirmation runs on submit)"}
      </button>
      {lastResult && (
        <p
          role="status"
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.875rem",
            fontWeight: 600,
            color: lastResult.success
              ? "var(--color-success)"
              : "var(--color-danger)",
          }}
        >
          {lastResult.simulated ? "[Simulated] " : ""}
          {lastResult.message}
        </p>
      )}
      <p
        style={{
          margin: "1rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Durations validate client-side as positive numbers for usability only —
        backend validation remains mandatory. Whether a configuration change
        affects existing cases or only future cases is pending the backend
        contract and is deliberately not assumed.
      </p>
      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
        Configuration history
      </h4>
      <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}>
        {selected.history.map((h) => (
          <li key={`${h.effectiveAt}-${h.initialSlaDays}`}>
            Initial {h.initialSlaDays} / supervisor +
            {h.supervisorEscalationDays} / senior +
            {h.seniorOfficerEscalationDays} days · effective{" "}
            {h.effectiveAt ? formatISTDateTime(h.effectiveAt) : "unknown"} ·
            actor {h.actor ?? "unknown"}
          </li>
        ))}
      </ul>
    </div>
  );
}
