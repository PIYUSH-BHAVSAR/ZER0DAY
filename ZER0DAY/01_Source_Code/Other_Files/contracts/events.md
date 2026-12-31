# Proposed events


Piyush supplies typed normalized input service and output DTO; Arjan supplies authenticated provider normalization. Provider-specific IDs stay adapter-side (or in explicitly approved metadata). Define stable inbound dedup key (provider + provider event ID), verified channel identity, and safe attachment reference. Persist before acknowledging a provider when needed; replay must not register another complaint.

Outbox event contract: event_id, type, grievance_id, authorized recipient reference, channel, language, template/payload, idempotency_key, due_at. Adapter returns delivery outcome (accepted/delivered/failed/unknown, provider reference if available, actual/simulated, retryable, sanitized error). Piyush owns outbox updates/retries. Provider acceptance is not delivery confirmation. Never reveal recipient details in public APIs.

## Milestone 4 review

See [typed ports](../backend/app/integrations/ports/channels.py) and [message examples](fixtures/citizen). Adapters derive a stable message_id from provider and event identity and pass a separately verified principal. Never copy a citizen ID from inbound JSON. Reuse IDs during offline retries. The HTTP web intake schema only accepts web.

DeliveryEvent carries a template ID and opaque recipient reference. Resolve destinations only after checking current consent and channel verification. Never deliver to seed contacts. A draft reminder before registration still needs a session-scoped contract. DeliveryOutcome reports execution mode separately from status. ACCEPTED does not mean DELIVERED. An actual provider timeout can produce UNKNOWN and must be reconciled before resending. Arjan returns outcomes. Piyush persists attempts and schedules retries. Duplicate event results must have no additional side effects.
