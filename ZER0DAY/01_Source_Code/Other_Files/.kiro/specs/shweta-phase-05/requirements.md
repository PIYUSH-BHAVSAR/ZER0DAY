# Phase 05 Requirements — Super Admin, Agent Observability and Simulated Clock (concise)

Owner: Shweta Kidile · Branch: feature/shweta · Scope: super-admin feature only.

## In scope (routes preserved, stubs replaced)
- `/super-admin` — extended with system overview metrics (invocations, tokens, costs, jobs, notifications; unavailable metrics render Unknown never 0), all infrastructure/agent health cards, links to observability sub-pages.
- `/super-admin/observability` — three-agent metric cards; filterable execution trace table (agent, status, date, grievanceRef, traceId); trace detail showing only backend-reported stages; token usage accessible SVG bar + table; estimated vs actual cost breakdown with currency separation; communication service usage (STT, TTS, IVR, WhatsApp, email) with provider health guard.
- `/super-admin/jobs` — scheduler status card (heartbeat, effective time, active/pending/failed counts); job execution table with status/type/retry/duration filtering; job detail; tool execution table (proposed vs executed/simulated labels); notification delivery table with channel/status filtering.
- `/super-admin/audit-logs` — filterable audit log table (actor type, action, outcome, date, correlationId); audit event detail; security events (sanitized — no raw payloads, no citizen data, suspicious ≠ confirmed fraud); masked configuration overview (never shows secrets).
- `/super-admin/demo` — demo clock card (realServerTime, effectiveTime, offset, demoEnabled, lastActor, lastResult); 1-day and 3-day advance buttons disabled when demoEnabled=false; AdvanceClockDialog with current→preview time, escalation warning, explicit confirmation, pending lock; escalation result table (grievance ref, submission date preserved, prev/new owner, prev/new deadline); clock history table; DemoModeNotice always shown; external observability provider link or "Not configured".

## Acceptance criteria (selected, testable)
- WHEN a service is NOT_CONFIGURED THEN its health card shows NOT_CONFIGURED text, never HEALTHY.
- WHEN a metric value is unavailable THEN it renders "Unknown", never "0".
- WHEN estimated cost and actual cost are both present THEN they are displayed with their classification labels; different currencies never combined.
- WHEN demo clock is disabled (demoEnabled=false) THEN advance buttons are absent; WHEN demoEnabled=true THEN buttons are present and require dialog confirmation.
- WHEN clock advances by 1 day THEN escalation results show officer→supervisor escalation, previous/new deadlines, original submission date unchanged.
- WHEN the same trigger reference is replayed THEN the mock returns no-op; a fresh advancement can legitimately create new eligible events.
- WHEN senior deadline expires THEN mandatory human intervention renders in both escalation result and history.
- WHEN real-mode adapters are called THEN every endpoint throws "pending backend contract… never falls back to mock data".
- WHEN verification runs THEN tsc, eslint, vitest (91 prior + new tests), vite build all exit 0.

## Out of scope
Live provider billing, actual backend escalation processing, Phase 06, modifying other feature modules' mock stores, exposing raw secrets/prompts/citizen data, adding chart libraries.
