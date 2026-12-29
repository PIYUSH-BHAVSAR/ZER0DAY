# Proposed transitions only


Agree exact enums in canonical schema before UI implementation. Proposed semantics:

- Draft: pending → reviewed/confirmed → submitted; incomplete/silent drafts remain drafts. Confirm reviewed revision only.
- Grievance: REGISTERED → ASSIGNED or HUMAN_REVIEW → IN_PROGRESS → EVIDENCE_REVIEW (physical where required) → AWAITING_CITIZEN_CONFIRMATION → CLOSED. Informational eligible cases can skip physical tasks. Authorized disputes reopen same ID (REOPENED); escalation owner/level is independent of status.
- Work order: BLOCKED → READY → IN_PROGRESS → EVIDENCE_REVIEW → COMPLETED as evidence requirements permit. A prerequisite must be completed before dependent task starts; validate DAG (no cycles). Invalid transitions rejected. Transfer loops without new progress escalate to human.
- Sensitive/identity-hiding, uncertain/low confidence, unsupported jurisdiction, missing verified source or suspicious evidence → appropriate human review. Sensitive reports never auto-close. Human review is not bypassed by model output.
- Routine informational auto-resolution requires confirmed registration, eligible policy, verified municipal source, relevant citations and explicit citizen feedback; revalidate policy before closure and execute auditable mock resolution webhook. Physical complaints cannot close on recommendation alone.
- Duplicates: separate unique citizen reports linked to one incident; only retries reuse the same grievance. Later independent recurrence creates a new incident. Individual dispute/feedback stays distinct.
- AI_SYSTEM and human actors remain distinguishable; audit every AI proposal, policy gate, state update, tool call, result, blocked operation and escalation with correlation/reference IDs. Log concise rationale, not private reasoning or raw sensitive content.
- One scheduler with exclusive job execution/lease or single worker. SLA risk from historical data is predictive, not confirmed breach. Reminders never imply consent. Repeated triggers are idempotent. Demo clock uses injected effective time only and is protected in demo mode.
