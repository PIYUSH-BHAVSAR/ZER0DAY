import React from "react";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { AuditLogTable } from "../components/audit/AuditLogTable";
import {
  AuditFiltersBar,
  filtersFromValues,
} from "../components/audit/AuditFilters";
import { SecurityEvents } from "../components/audit/SecurityEvents";
import { ConfigurationOverview } from "../components/health/ConfigurationOverview";
import {
  useAuditEvents,
  useSecurityEvents,
  useSafeConfiguration,
  useObservabilityIntegration,
} from "../hooks/useSuperAdminData";

export function AuditLogsPage() {
  const [filterValues, setFilterValues] = React.useState<
    Record<string, string>
  >({});
  const filters = filtersFromValues(filterValues);
  const audit = useAuditEvents(filters);
  const security = useSecurityEvents();
  const config = useSafeConfiguration();
  const observability = useObservabilityIntegration();

  return (
    <div>
      <PageHeader
        title="Audit Logs and Security"
        subtitle="Read-only audit trail, security events and masked configuration overview"
      />
      <DemoModeBanner />
      <SectionCard title="Audit filters">
        <AuditFiltersBar
          values={filterValues}
          onChange={(key, value) =>
            setFilterValues((v) => ({ ...v, [key]: value }))
          }
          onClear={() => setFilterValues({})}
        />
      </SectionCard>
      <SectionCard title="Audit log">
        {audit.loading ? (
          <LoadingState />
        ) : audit.error ? (
          <ErrorState message={audit.error} onRetry={audit.refetch} />
        ) : (
          <AuditLogTable events={audit.data ?? []} loading={false} />
        )}
      </SectionCard>
      <SectionCard title="Security events">
        {security.loading ? (
          <LoadingState />
        ) : security.error ? (
          <ErrorState message={security.error} onRetry={security.refetch} />
        ) : (
          <SecurityEvents events={security.data ?? []} />
        )}
      </SectionCard>
      <SectionCard title="Configuration overview (masked)">
        {config.loading ? (
          <LoadingState />
        ) : config.error ? (
          <ErrorState message={config.error} onRetry={config.refetch} />
        ) : (
          <ConfigurationOverview config={config.data!} />
        )}
      </SectionCard>
      <SectionCard title="External observability integration">
        {observability.loading ? (
          <LoadingState />
        ) : observability.data?.status === "NOT_CONFIGURED" ||
          !observability.data ? (
          <p
            style={{
              margin: 0,
              fontSize: "0.875rem",
              color: "var(--color-text-secondary)",
            }}
          >
            External observability provider is not configured. The internal
            trace viewer is available on the Observability page.
          </p>
        ) : (
          <dl style={{ margin: 0, fontSize: "0.875rem" }}>
            <div>
              <dt style={{ fontWeight: 600 }}>Provider:</dt>
              <dd style={{ margin: "0.25rem 0 0" }}>
                {observability.data.providerName ?? "Unknown"}
              </dd>
            </div>
            <div style={{ marginTop: "0.5rem" }}>
              <dt style={{ fontWeight: 600 }}>Status:</dt>
              <dd style={{ margin: "0.25rem 0 0" }}>
                {observability.data.status}
              </dd>
            </div>
            {observability.data.authorizedTraceUrl && (
              <div style={{ marginTop: "0.5rem" }}>
                <dt style={{ fontWeight: 600 }}>Authorized trace link:</dt>
                <dd style={{ margin: "0.25rem 0 0" }}>
                  <a
                    href={observability.data.authorizedTraceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {observability.data.authorizedTraceUrl}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        )}
      </SectionCard>
    </div>
  );
}
