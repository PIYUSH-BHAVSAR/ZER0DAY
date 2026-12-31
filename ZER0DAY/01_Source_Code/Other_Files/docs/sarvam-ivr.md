# Sarvam Voice Agents HTTP Tool integration

The independent endpoint is `POST /api/channels/ivr/webhook`. Sarvam handles telephony, speech recognition, and speech synthesis. This endpoint accepts a text turn and delegates intake and registration to the existing `receive()`, `resume()`, and `confirm()` services. No Sarvam REST STT/TTS call occurs here.

## Configuration

Set `SARVAM_IVR_API_TOKEN` in the backend's private environment. An empty value disables the endpoint with HTTP 404. Generate a strong value with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Apply migration `0006_sarvam_ivr` before enabling the route. The migration adds only `ivr_calls` and `ivr_turns`. Run behind HTTPS and configure request size limits and rate limiting at the public proxy. Do not expose `.env`, the development simulator, or loopback speech routes.

## Contract

Required JSON body (no extra fields):

```json
{
  "interaction_id": "unique-call-id",
  "caller_id": "sarvam-user-identifier",
  "message_id": "unique-id-for-this-spoken-turn",
  "message": "Citizen's transcribed message",
  "language": "mr"
}
```

`interaction_id` and `message_id` are 1–128 characters containing letters, digits, `_`, `.`, `:`, or `-`. `caller_id` and `message` are nonempty trimmed strings up to 4096 characters. Language is `mr`, `hi`, or `en`; `mr-IN`, `hi-IN`, and `en-IN` are normalized. The same `interaction_id` and `message_id` with the same body returns the saved response. Changed content for a used message ID returns HTTP 409. Each call gets a new isolated guest citizen identity; a caller number never grants access to earlier calls or web sessions.

Success JSON:

```json
{
  "session_id": "backend-session-uuid",
  "reply": "Citizen-facing text for Sarvam to speak",
  "language": "mr",
  "status": "collecting_details",
  "ready_to_confirm": false,
  "reference": null
}
```

Statuses are `collecting_details`, `awaiting_confirmation`, `registered`, and `human_review`. `reference` is returned only after the canonical confirmation service registers a grievance. Authentication, validation, and conflict failures use the existing intake error shape. Backend unavailability returns status `error` and a localized retry message with HTTP 503.

When intake is complete, the adapter speaks the current draft and asks for a clear yes or a correction. It only calls `confirm()` after an exact unambiguous affirmative phrase. A correction is passed to `receive()`; silence never submits. The adapter retains the reviewed revision, schema version, and stable submission UUID in its IVR table.

## Local test

Start the existing backend with its database and provider configuration. In PowerShell:

```powershell
$env:SARVAM_IVR_API_TOKEN = '<private-generated-token>'
curl.exe -X POST 'http://127.0.0.1:8000/api/channels/ivr/webhook' -H "Authorization: Bearer $env:SARVAM_IVR_API_TOKEN" -H 'Content-Type: application/json' --data-raw '{"interaction_id":"demo-call-1","caller_id":"demo-caller","message_id":"demo-turn-1","message":"A water pipe is leaking near the market","language":"en"}'
```

Use the same interaction ID and a new message ID for each spoken turn. Retry with the identical body and message ID. For a fresh call, use a fresh interaction ID. Use synthetic caller data while testing.

## Sarvam API Tool

- Name: `nyayasetu_intake_turn`.
- Lifecycle: **During conversation** (`run`). Invoke for every complete citizen utterance, including corrections and explicit confirmation.
- Method/URL: `POST https://<public-host>/api/channels/ivr/webhook`.
- Auth: Bearer token, entered through Sarvam's masked secret input; value is `SARVAM_IVR_API_TOKEN`.
- Header: `Content-Type: application/json`.
- Body: bind `interaction_id` to Sarvam **Interaction ID** and `caller_id` to inbound **User Identifier**. Bind `message` to the latest spoken citizen utterance, `language` to an agent variable restricted to Marathi/Hindi/English, and `message_id` to a stable unique identifier for that utterance.
- Response template: speak `reply` exactly. Save `session_id`, `status`, `ready_to_confirm`, and `reference` into variables if needed. Do not invent a reference or submit through any other path.
- Timeout/failure: choose a timeout up to Sarvam's 30-second limit. On failure, ask the caller to retry the same turn; do not claim registration.

Suggested agent instruction: “For each complete caller utterance, call `nyayasetu_intake_turn` once with the exact transcript and current language. Speak only its `reply`. When the backend asks for review, read its full reply and wait for the citizen's clear confirmation or correction. Never say a complaint is registered without a returned reference.”

**Turn-ID limitation:** Sarvam's published Voice Agents API Tool documentation exposes Interaction ID but does not document a stable per-turn identifier. The integration therefore requires a `message_id` supplied by the tool configuration or surrounding orchestration that remains identical on HTTP retries and differs for every new utterance. If the Sarvam builder cannot provide that guarantee, exact retry idempotency cannot be guaranteed by HTTP Tool configuration alone; verify this in the Sarvam Test panel before live calls. Do not derive `message_id` from Interaction ID alone.

For public testing, terminate TLS at a controlled reverse proxy or HTTPS tunnel to the local backend. Restrict the proxy to the IVR path, use the bearer token, enforce body size and rate limits, and allowlist Sarvam's documented source IPs if appropriate. Use `GET /api/health` only as a reachability check; it does not check database or AI providers.

Sources: [Sarvam API Tool](https://docs.sarvam.ai/voice-agents/build/tools/https-tool), [Sarvam variables](https://docs.sarvam.ai/voice-agents/build/variables-personalization), [Sarvam telephony](https://docs.sarvam.ai/voice-agents/deploy/telephony).
