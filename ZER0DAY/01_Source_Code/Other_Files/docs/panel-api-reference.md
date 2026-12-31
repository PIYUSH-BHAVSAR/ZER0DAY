# Implemented panel API reference

Generated from [OpenAPI](../contracts/openapi.json). Schema names refer to its components.
Regenerate from backend with `python -m scripts.panel_reference`.

| Method | Path | Input | Success output |
|---|---|---|---|
| POST | `/api/channels/simulate/{channel}/webhook` | channel (path, string); application/json: Turn | 200 SimulatedTurn |
| GET | `/api/channels/simulate/{channel}/sessions/{id}` | channel (path, string); id (path, string) | 200 SessionView |
| POST | `/api/channels/simulate/{channel}/sessions/{id}/confirm` | channel (path, string); id (path, string); application/json: Confirmation | 200 Receipt |
| GET | `/api/channels/whatsapp/meta/webhook` | hub.mode (query, string); hub.verify_token (query, string); hub.challenge (query, string) | 200 object |
| POST | `/api/channels/whatsapp/meta/webhook` | None | 200 object |
| GET | `/api/auth/me` | None | 200 Principal |
| GET | `/api/auth/contact` | None | 200 ContactStatus / null |
| PUT | `/api/auth/contact` | application/json: ContactInput | 200 ContactStatus |
| DELETE | `/api/auth/contact` | None | 204  |
| POST | `/api/intake/messages` | application/json: Message | 200 SessionView |
| GET | `/api/intake/sessions/{id}` | id (path, string) | 200 SessionView |
| POST | `/api/intake/sessions/{id}/attachments` | id (path, string); channel (query, string); image/png: binary; image/jpeg: binary; application/pdf: binary | 201 StagedAttachment |
| POST | `/api/intake/sessions/{id}/confirm` | id (path, string); application/json: Confirmation | 200 Receipt |
| POST | `/api/citizen/cases/review-email` | None | 200 ContactStatus |
| GET | `/api/citizen/cases` | offset (query, integer); limit (query, integer) | 200 array of Status |
| GET | `/api/citizen/cases/{reference}` | reference (path, string) | 200 Status |
| POST | `/api/citizen/cases/{reference}/feedback` | reference (path, string); application/json: Decision | 200 Status |
| GET | `/api/citizen/cases/{reference}/whatsapp` | reference (path, string) | 200 SubscriptionStatus |
| POST | `/api/citizen/cases/{reference}/whatsapp` | reference (path, string); application/json: WhatsAppRequest | 200 SubscriptionStatus |
| DELETE | `/api/citizen/cases/{reference}/whatsapp` | reference (path, string) | 200 SubscriptionStatus |
| GET | `/api/work-orders` | None | 200 array of OrderView |
| PATCH | `/api/work-orders/{order_id}/status` | order_id (path, uuid); application/json: StatusChange | 200 OrderView |
| POST | `/api/work-orders/{order_id}/transfer` | order_id (path, uuid); application/json: TransferRequest | 200 OrderView |
| GET | `/api/work-orders/{order_id}/intelligence` | order_id (path, uuid) | 200 array of Intelligence |
| GET | `/api/work-orders/{order_id}/evidence` | order_id (path, uuid) | 200 array of EvidenceRecord |
| POST | `/api/work-orders/{order_id}/evidence` | order_id (path, uuid); revision (query, integer); captured_at (query, date-time / null); latitude (query, number / null); longitude (query, number / null); accuracy (query, number / null); visual_consent (query, boolean) | 200 EvidenceView |
| POST | `/api/work-orders/{order_id}/evidence/{evidence_id}/review` | order_id (path, uuid); evidence_id (path, uuid); application/json: EvidenceReview | 200 OrderView |
| GET | `/api/work-orders/{order_id}/evidence/{evidence_id}/image` | order_id (path, uuid); evidence_id (path, uuid) | 200 object |
| GET | `/api/grievances/{grievance_id}/sla` | grievance_id (path, uuid) | 200 RiskView |
| POST | `/api/demo/clock/advance` | application/json: ClockAdvance | 200 ClockResult |
| GET | `/api/admin/analytics` | start (query, date-time / null); end (query, date-time / null) | 200 Analytics |
| GET | `/api/admin/hotspots` | page (query, integer); page_size (query, integer) | 200 Page_Hotspot_ |
| GET | `/api/super-admin/health` | None | 200 TechnicalHealth |
| GET | `/api/admin/audit-logs` | page (query, integer); page_size (query, integer) | 200 Page_AuditEntry_ |
| GET | `/api/public/grievances` | page (query, integer); page_size (query, integer) | 200 Page_PublicIssue_ |
| GET | `/api/public/stats` | None | 200 PublicStats |
| GET | `/api/admin/reviews` | page (query, integer); page_size (query, integer) | 200 Page_ReviewSummary_ |
| GET | `/api/admin/sla-config` | page (query, integer); page_size (query, integer) | 200 Page_RuleSummary_ |
| GET | `/api/admin/policies/active` | page (query, integer); page_size (query, integer) | 200 Page_RuleSummary_ |
| GET | `/api/admin/escalations` | page (query, integer); page_size (query, integer) | 200 Page_EscalationSummary_ |
| GET | `/api/super-admin/jobs` | page (query, integer); page_size (query, integer) | 200 Page_JobSummary_ |
| GET | `/api/super-admin/audit-logs` | page (query, integer); page_size (query, integer) | 200 Page_TechnicalEvent_ |
| GET | `/api/admin/departments` | None | 200 array of DepartmentOption |
| POST | `/api/admin/policies/validate` | application/json: RuleEdit | 200 Preview |
| POST | `/api/admin/policies/apply` | application/json: Apply | 200 Preview |
| GET | `/api/department/reviews` | page (query, integer); page_size (query, integer) | 200 Page_DepartmentReview_ |
| POST | `/api/department/reviews/{grievance_id}/acknowledge` | grievance_id (path, uuid); application/json: ReviewAcknowledgement | 200 object |
| POST | `/api/admin/reviews/{review_id}/decision` | review_id (path, uuid); application/json: ReviewDecision | 200 object |
| POST | `/api/department/reviews/{review_id}/decision` | review_id (path, uuid); application/json: ReviewDecision | 200 object |
| GET | `/api/admin/performance` | None | 200 array of Performance |
| GET | `/api/super-admin/notifications` | page (query, integer) | 200 Page_Delivery_ |
| POST | `/api/super-admin/jobs/{job_id}/retry` | job_id (path, uuid) | 200 object |
| POST | `/api/super-admin/notifications/{notification_id}` | notification_id (path, uuid); application/json: DeliveryCommand | 200 object |
| GET | `/api/super-admin/agents/executions` | page (query, integer) | 200 Page_Execution_ |
| GET | `/api/super-admin/agents/executions/{execution_id}/trace` | execution_id (path, uuid) | 200 ExecutionTrace |
| GET | `/api/health` | None | 200 Health |
