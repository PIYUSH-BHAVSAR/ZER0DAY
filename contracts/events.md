# Proposed events


Piyush supplies typed normalized input service and output DTO; Arjan supplies authenticated provider normalization. Provider-specific IDs stay adapter-side (or in explicitly approved metadata). Define stable inbound dedup key (provider + provider event ID), verified channel identity, and safe attachment reference. Persist before acknowledging a provider when needed; replay must not register another complaint.

Outbox event contract: event_id, type, grievance_id, authorized recipient reference, channel, language, template/payload, idempotency_key, due_at. Adapter returns delivery outcome (accepted/delivered/failed/unknown, provider reference if available, actual/simulated, retryable, sanitized error). Piyush owns outbox updates/retries. Provider acceptance is not delivery confirmation. Never reveal recipient details in public APIs.
