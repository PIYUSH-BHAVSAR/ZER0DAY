# Milestone 6 | Intake channels

The running contract includes private attachment staging, explicit confirmation and authenticated development callbacks for IVR and WhatsApp. See [channel examples](../docs/citizen-channels.md). The draft must match an active category before confirmation. Consumer review is pending.

# 0.3.0 | Text intake

POST /api/intake/messages accepts web text with an empty attachments array and persists one owner-scoped turn. GET /api/intake/sessions/{id} resumes the saved draft. See the [web intake handoff](../docs/api.md) for retries, conflicts and language handling.

Both routes are in the live specification for local development. Consumer review remains pending. The confirmation endpoint stays in the proposal. No database migration is needed.

# 0.3.0-draft | Milestone 4 review

[Proposed OpenAPI](openapi.proposed.json) lists unsigned-off operations only. The separate running API has since been extended by 0.3.0. See [handoff](../docs/api.md) for the synthetic examples and remaining decisions. Each top-level request, response and channel message schema links to test files through x-fixtures. AuthError is the existing shared error envelope, also used for proposed business errors.

Proposed additions beyond the route list in section 5 include the scoped review queue and review actions. Only the reviewer for the relevant department may act on restricted cases. Web messages cannot select IVR or WhatsApp. Both adapters use the internal intake port. No provider callback payload has been approved.

# 0.2.0 | Local identity contract for consumer review

All /api/auth operations require a Supabase user access token including guest sessions. No phone number or contact field is required to start. Errors include code, message, fields, retryable and correlation_id. Expect 401 for invalid sessions, 403 for disabled users, 422 for invalid contact input and 503 for unavailable dependencies.

| Operation | Contract |
|---|---|
| GET /api/auth/me | Lazily create the internal user and return user_id, guest and scoped grants. Citizen access is implicit. Never accept roles from client metadata. |
| GET /api/auth/contact | Return null for manual tracking or channel and verified flag. Never echo the destination. |
| PUT /api/auth/contact | Replace the callerÃ¢â‚¬â„¢s current preference with explicit consent. Send channel, destination and consent=true. Use email, sms, voice or whatsapp. Phone destinations require international format. |
| DELETE /api/auth/contact | Withdraw consent and remove the stored preference. Idempotent 204. |

Arjan can skip contact collection. A verified matching Supabase email or phone permits verified status for email or SMS/voice respectively. WhatsApp needs its own verification and stays pending. Unverified entries cannot be used for delivery. Identity links are separate from preferences. The internal verified-link lookup expects a trusted adapter to verify ownership first. IVR caller ID alone is insufficient.

Shweta can use grants for navigation. Enforce permissions independently on every future protected server resource using the loaded resource owner and department. Admin, super_admin and reviewer privileges are distinct. Public health remains unchanged.

Private tracking helpers are internal only. The proposed 90-day rotating secret is scoped to one grievance. Store its digest only. Registration, redemption UI, delivery, channel onboarding and recovery flows await their respective milestones. No business endpoints are implied.

# 0.1.0

GET /api/health returns HTTP 200 and {"status":"ok"} for a responsive API process. See ../docs/api.md for pending contracts.
