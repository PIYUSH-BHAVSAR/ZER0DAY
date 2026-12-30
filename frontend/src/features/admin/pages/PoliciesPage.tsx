import React from "react";
import { adminApi } from "../api/index";
import type {
  ActionResult,
  PolicyApplyResult,
  PolicyChange,
  PolicyImpactPreview,
  PolicyValidationRequest,
  PolicyValidationResult,
} from "../api/contracts";
import {
  useActivePolicy,
  useCategoryMaster,
  useDynamicFieldDefinitions,
  usePolicyHistory,
} from "../hooks/useAdminData";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { ActivePolicyCard } from "../components/policies/ActivePolicyCard";
import { CategoryMasterTable } from "../components/policies/CategoryMasterTable";
import { PolicyUpload } from "../components/policies/PolicyUpload";
import { ValidationResultView } from "../components/policies/ValidationResult";
import { PolicyChangePreview } from "../components/policies/PolicyChangePreview";
import { PolicyApplyDialog } from "../components/policies/PolicyApplyDialog";
import { PolicyHistory } from "../components/policies/PolicyHistory";

export function PoliciesPage() {
  const activePolicy = useActivePolicy();
  const categoryMaster = useCategoryMaster();
  const dynamicFields = useDynamicFieldDefinitions();
  const history = usePolicyHistory();

  const [validation, setValidation] =
    React.useState<PolicyValidationResult | null>(null);
  const [previewChanges, setPreviewChanges] = React.useState<PolicyChange[]>(
    [],
  );
  const [previewImpact, setPreviewImpact] =
    React.useState<PolicyImpactPreview | null>(null);
  const [validatePending, setValidatePending] = React.useState(false);
  const [applyOpen, setApplyOpen] = React.useState(false);
  const [applyPending, setApplyPending] = React.useState(false);
  const [applyResult, setApplyResult] = React.useState<
    PolicyApplyResult | ActionResult | null
  >(null);

  function refetchPolicyData() {
    activePolicy.refetch();
    categoryMaster.refetch();
    dynamicFields.refetch();
    history.refetch();
  }

  async function validate(request: PolicyValidationRequest) {
    setValidatePending(true);
    setValidation(null);
    setPreviewChanges([]);
    setPreviewImpact(null);
    setApplyResult(null);
    try {
      const result = await adminApi.validatePolicyUpdate(request);
      setValidation(result);
      if (result.valid && result.previewReference) {
        const preview = await adminApi.getPolicyChangePreview(
          result.previewReference,
        );
        setPreviewChanges(preview.changes);
        setPreviewImpact(preview.impact);
      }
    } catch (err: unknown) {
      setValidation({
        valid: false,
        errors: [],
        warnings: [
          err instanceof Error ? err.message : "Validation request failed.",
        ],
      });
    } finally {
      setValidatePending(false);
    }
  }

  async function apply() {
    if (!validation?.previewReference || !validation.proposedVersion) return;
    setApplyPending(true);
    try {
      const result = await adminApi.applyPolicyUpdate({
        previewReference: validation.previewReference,
        proposedVersion: validation.proposedVersion,
      });
      setApplyResult(result);
      if (result.success) {
        setApplyOpen(false);
        refetchPolicyData();
      }
    } catch (err: unknown) {
      setApplyResult({
        simulated: true,
        success: false,
        message: err instanceof Error ? err.message : "Apply request failed.",
      });
    } finally {
      setApplyPending(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Policy and Category Master Management"
        subtitle="Upload, validate, preview and explicitly apply policy updates — backend parsing and validation remain authoritative"
      />
      <DemoModeBanner />

      <SectionCard title="Active policy version">
        {activePolicy.error ? (
          <ErrorState
            message={activePolicy.error}
            onRetry={activePolicy.refetch}
          />
        ) : activePolicy.loading && !activePolicy.data ? (
          <LoadingState />
        ) : (
          <ActivePolicyCard policy={activePolicy.data!} />
        )}
      </SectionCard>

      <SectionCard title="Policy update upload and validation">
        <PolicyUpload
          onValidate={(request) => void validate(request)}
          pending={validatePending}
        />
        <div style={{ marginTop: "1rem" }}>
          <ValidationResultView result={validation} />
        </div>
        {validation?.valid && previewChanges.length > 0 && (
          <button
            type="button"
            onClick={() => setApplyOpen(true)}
            style={{
              marginTop: "1rem",
              padding: "0.5rem 0.875rem",
              border: "none",
              borderRadius: "0.375rem",
              background: "var(--color-primary)",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Review impact and apply update
          </button>
        )}
      </SectionCard>

      <SectionCard title="Policy change preview (old value → new value)">
        <PolicyChangePreview changes={previewChanges} impact={previewImpact} />
      </SectionCard>

      <SectionCard title="Category master (active version)">
        {categoryMaster.error ? (
          <ErrorState
            message={categoryMaster.error}
            onRetry={categoryMaster.refetch}
          />
        ) : (
          <CategoryMasterTable
            entries={categoryMaster.data ?? []}
            dynamicFields={dynamicFields.data ?? []}
            loading={categoryMaster.loading}
          />
        )}
      </SectionCard>

      <SectionCard title="Policy version and reconciliation history">
        {history.error ? (
          <ErrorState message={history.error} onRetry={history.refetch} />
        ) : history.loading && !history.data ? (
          <LoadingState />
        ) : (
          <PolicyHistory entries={history.data ?? []} />
        )}
      </SectionCard>

      <PolicyApplyDialog
        open={applyOpen}
        proposedVersion={validation?.proposedVersion ?? ""}
        impact={previewImpact}
        pending={applyPending}
        result={applyResult}
        onConfirm={() => void apply()}
        onCancel={() => setApplyOpen(false)}
      />
    </div>
  );
}
