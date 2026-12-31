# Experimental Sarvam IVR v2

`POST /api/channels/ivr/v2/webhook` uses the same JSON request, Bearer token, and response structure as IVR v1. Sarvam remains pointed at `/api/channels/ivr/webhook` until v2 is validated. V2 has separate `ivr_v2_calls` and `ivr_v2_turns` tables and a single structured model call for ordinary turns.

V2 preserves a spoken landmark separately from verified locality and taluka. It requires a successful existing Google geocoding lookup before preparing a canonical session; an unverified location cannot be registered. The internal bridge checks current policy, category, required fields, jurisdiction, ownership, channel, and revision before creating a canonical IVR session. Explicit spoken confirmation then invokes the unchanged `confirm()` service. No v2 request accepts attachments.

Example request:

```json
{"interaction_id":"test-call-1","caller_id":"synthetic-caller","message_id":"turn-1","message":"आमच्या परिसरात पाणी येत नाही","language":"mr"}
```

Example collecting response:

```json
{"session_id":"backend-call-key","reply":"तुमच्या परिसराचे किंवा वॉर्डचे नाव सांगा.","language":"mr","status":"collecting_details","ready_to_confirm":false,"reference":null}
```

Use a distinct, retry-stable `message_id` for each spoken turn. Configure Sarvam's HTTP Tool with method POST, the public HTTPS URL ending `/api/channels/ivr/v2/webhook`, `Content-Type: application/json`, and the existing masked IVR Bearer secret. Map Interaction ID and inbound User Identifier to the corresponding request fields, and speak only `reply`. Do not switch the existing tool URL until migrated database tests and live call validation pass.
