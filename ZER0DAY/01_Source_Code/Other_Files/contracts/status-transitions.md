# Proposed transitions only


Agree exact enums in canonical schema before UI implementation. Proposed semantics:

- Draft: pending â†’ reviewed/confirmed â†’ submitted; incomplete/silent drafts remain drafts. Confirm reviewed revision only.
- Grievance: REGISTERED â†’ ASSIGNED or HUMAN_REVIEW â†’ IN_PROGRESS â†’ EVIDENCE_REVIEW (physical where required) â†’ AWAITING_CITIZEN_CONFIRMATION â†’ CLOSED. Informational eligible cases can skip physical tasks. Authorized disputes reopen same ID (REOPENED); escalation owner/level is independent of status.
- Work order: BLOCKED â†’ READY â†’ IN_PROGRESS â†’ EVIDENCE_REVIEW â†’ COMPLETED as evidence requirements permit. A prerequisite must be completed before dependent task starts; validate DAG (no cycles). Invalid transitions rejected. Transfer loops without new progress escalate to human.
- Sensitive/identity-hiding, uncertain/low confidence, unsupported jurisdiction, missing verified source or suspicious evidence â†’ appropriate human review. Sensitive reports never auto-close. Human review is not bypassed by model output.
- Routine informational auto-resolution requires confirmed registration, eligible policy, verified municipal source, relevant citations and explicit citizen feedback; revalidate policy before closure and execute auditable mock resolution webhook. Physical complaints cannot close on recommendation alone.
- Duplicates: separate unique citizen reports linked to one incident; only retries reuse the same grievance. Later independent recurrence creates a new incident. Individual dispute/feedback stays distinct.
- AI_SYSTEM and human actors remain distinguishable; audit every AI proposal, policy gate, state update, tool call, result, blocked operation and escalation with correlation/reference IDs. Log concise rationale, not private reasoning or raw sensitive content.
- One scheduler with exclusive job execution/lease or single worker. SLA risk from historical data is predictive, not confirmed breach. Reminders never imply consent. Repeated triggers are idempotent. Demo clock uses injected effective time only and is protected in demo mode.

## Milestone 4 review

The proposed wire values are in [grievance.py](../backend/app/schemas/grievance.py) and [work_order.py](../backend/app/schemas/work_order.py). Unconfirmed drafts use revision, schema_version and ready_to_confirm. Only an explicit boolean true confirms. Changed content under an existing submission ID returns 409 IDEMPOTENCY_CONFLICT. Preserve owner and original reference on reopen.

| Current work state | Proposed command | Guard and result |
|---|---|---|
| BLOCKED | No START | Wait for server to mark prerequisites complete |
| READY | START | All prerequisites complete, scoped permission and matching version yield IN_PROGRESS |
| IN_PROGRESS | UPDATE_PROGRESS | Record progress and advance version |
| IN_PROGRESS | SUBMIT_EVIDENCE | Evidence references required, advance to EVIDENCE_REVIEW |
| EVIDENCE_REVIEW | Authorized review | Return for work or mark COMPLETED after checks |

Transfer uses a separate command, target department and reason. Reject stale versions, blocked commands and loops. The scope of review actions for evidence is still pending. Completing an order does not close a grievance.
