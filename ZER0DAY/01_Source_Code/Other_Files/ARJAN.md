# Arjan Pathan — Citizen Input, Web App, IVR and WhatsApp
**Project:** Intelligent Agentic Grievance Redressal System | HackFusion 4.0  
**Source of truth:** PROJECT_CONTEXT.md §§ 2–7, 10–15, 18–25  
**Owner:** Arjan Pathan | **Collaborators:** Piyush Bhavsar (core backend), Shweta Kidile (staff and public interfaces)  
**Status:** Implementation assignment, not completed functionality.

## 1. Mission and responsibility boundary
Build every citizen-facing input and private interaction channel. A citizen must be able to report a problem naturally in Marathi, Hindi or English, correct and confirm the complete complaint, receive an individual tracking reference, follow its progress, and confirm or dispute the resolution. The same workflow must work through web, phone and WhatsApp. Handle interrupted conversations, poor internet and channel communication reliably.

You own the citizen web/PWA routes, channel-specific backend adapters and webhook routes, speech/telephony integration, notification delivery adapters and citizen feedback screens. Piyush owns canonical sessions, intake agent, classification, RAG, policy, DB, registration, status changes, evidence analysis, reminders/outbox business logic and authorization. Shweta owns the public landing/transparency site and all staff screens. The public site links to your private citizen routes; it must not duplicate them.

## 2. Recommended layout
Use the existing repository and compatible stack; these are proposed ownership paths, not mandatory migrations.

- `frontend/src/pages/citizen/`: chat, private tracking, confirmation and feedback.
- `frontend/src/components/citizen/`: language switch, chat message, recording, attachment, location, status timeline, offline indicator.
- `frontend/src/offline/`: service worker, IndexedDB draft and sync queue.
- `backend/app/integrations/`: Sarvam, telephony, WhatsApp, email/SMS and notification delivery adapters.
- `backend/app/api/`: channel-specific webhook handlers only; coordinate with Piyush.
- Tests for citizen UI, adapters, webhook authentication, offline sync, reconnection, feedback and delivery.
- Shared API client/auth/types are coordinated with Shweta; Piyush publishes backend schemas. No separate backend, database, AI agent or duplicate authentication framework.

## 3. Citizen web app / PWA (P0)
### Routes and screens
| Screen | Function |
|---|---|
| Citizen start | Choose Marathi / Hindi / English; start or resume authenticated complaint session. |
| Grievance chat | Text, voice, photo, location with consent; show assistant questions and user replies; display upload states. |
| Review draft | Structured complaint summary; highlight missing fields; edit any wrong fact; confirm current revision. |
| Submission receipt | Unique server-issued grievance reference, submission time, expected next step; avoid promising resolution. |
| My grievances / tracking | Authorized individual case list/detail and timeline, status, allowed owner/department, estimated or current deadline where permitted, information request and citizen-safe evidence. |
| Routine response | Display municipal answer with document title/page citation and answer limitations; ask whether it solved the problem. |
| Resolution feedback | Secure authenticated/token link, confirm or dispute, optional comments/current-condition camera evidence. |
| Offline / resume | Show saved draft, queued submission, sync result, errors and retry. |

Use responsive, low-bandwidth, accessible design: readable type, large touch targets, keyboard input and labeled voice controls; language preference applies to all citizen messages. Show genuine pending/failed states; never show a fake success ticket. Do not force GPS or photo when unavailable; ask locality/landmark or follow current policy alternatives. Do not expose sensitive policy notes, raw AI traces, other citizen reports or exact private location.

### Conversational sequence
1. Start/resume verified session with channel, language and stable citizen identity.
2. Capture natural-language input (including code-switching and colloquial Marathi/Hindi); preserve original text/transcript.
3. Send one message to Piyush's intake endpoint. Render server response, structured draft, missing fields, revision and active schema version; do not classify or invent values in frontend.
4. Ask only the next missing details supplied by the backend. Let citizens answer in speech or text.
5. Show the entire citizen-facing summary: description, category suggestion, location, duration, urgency, severity if relevant, affected population, attachments and dynamic required fields. Distinguish AI suggestions from user facts.
6. Permit corrections; refresh summary after corrections. Explicit confirmation must reference the reviewed revision. If backend returns new schema/missing fields, collect just those and reconfirm.
7. Submit stable idempotency key. Render returned reference after successful registration. A replay returns the same reference; a separate complaint gets a distinct key.
8. Present citizen-safe tracking and notifications; separate complaint confirmation from later resolution confirmation.
9. On error or timeout retain draft and retry without duplicate submission.

Avoid assuming a fixed category list or hard-coded questions. Policy V2–V4 can change the required fields at runtime. Sensitive complaints can be accepted normally but only show restricted citizen-safe status; the server decides review and privacy.

### Attachments and location
- Optional browser microphone; clear permission prompt, record/stop/preview and upload; display transcript so citizen can correct it. Handle no permission and unsupported recording with text fallback.
- Camera/upload for report evidence; identify stage (before or citizen verification), capture device date/time, server receipt time (set by backend), consented GPS and accuracy when available. Never invent missing coordinates/timestamps; note offline upload.
- Do not require GPS from users who deny permission. Offer broad locality/landmark. Validate size/type client-side as a convenience; backend validates again, stores private bytes and performs hash/perceptual/CV checks.
- Clear accidental photos before submission. Avoid putting photo blobs, phone numbers or exact coordinates in URL/local logs. Do not expose storage credentials.

## 4. IVR / telephone channel (P0)
### Responsibility
Build telephony provider adapter and Sarvam AI speech recognition/synthesis integration. Sarvam supplies speech processing; a separate configured telephony provider is needed for a real call. Implement a clearly labeled local audio/call-event simulator if credentials are absent; no promise of free telephony.

### Call flow
1. Authenticate inbound provider webhook and deduplicate call/event IDs.
2. Establish call-to-session mapping and language selection. For a returning caller, verify identity before sharing prior complaint data; if several unfinished drafts, ask which to resume.
3. Capture audio turn; call Sarvam STT, or mock transcript for local tests. Pass transcript and stable message ID to unified intake API.
4. Receive short citizen-language response; synthesize using TTS, return/play audio through telephony adapter.
5. Persist each turn via core session service. Handle timeouts, dropped calls, silence, unclear speech, STT errors and retries without losing accepted turns.
6. On reconnect, verified caller hears concise previous summary and next missing question; never start duplicate complaint just because caller reconnects.
7. Once complete, read whole structured complaint aloud including AI category suggestion; ask explicit yes or correction. Ambiguous response/silence is not confirmation.
8. Send confirm request with reviewed revision and stable submission key; read grievance ID and offer authorized update preference. For callers without photos/GPS collect broad location and use manual review if needed.
9. Offer verified tracking/feedback if supported using same citizen-safe service. No readout of another caller's data.

### Implementation checklist
- Define telephony and speech provider interfaces; runtime mock/real toggle. Store secrets only on backend environment; sample env contains placeholders.
- Map provider events to canonical channel/message/session; enforce signature validation, body limits, replay checks and sanitized correlation logs.
- Maintain call IDs, timestamp and duration; report latency, error, speech usage/cost if available to Piyush's metrics interface for super admin display. Unknown prices stay unknown.
- Test real conversation if credentials exist; otherwise demo mock IVR with visibly simulated calls, callback replay and recovery.

## 5. WhatsApp bot (P0)
- Configure approved provider webhook verification and signature validation. Do not contact synthetic department addresses.
- Map provider message IDs to a stable canonical message ID and verified citizen; duplicate callbacks must not create duplicate messages or tickets.
- Handle text, voice notes (reuse STT), photos/private attachments and location when available. Validate media downloads through trusted provider mechanisms.
- Maintain conversation using unified session service, not an in-memory-only bot state. Recover unfinished draft after restart, with secure identity linking to web/IVR (never assume matching number is sufficient authorization across channels).
- Use the backend's missing-field prompts and structured summary. Support simple confirmation/correction choices or explicit text confirmation; confirm only the current revision.
- Reply with ticket reference, status updates and secure feedback link. Authenticate before private lookup.
- Support preferred language, concise messages, delivery callbacks and failures; avoid publishing sensitive grievance descriptions in notifications.
- Build mock webhook/sample message simulator first and label responses/delivery status as simulated. If real integration succeeds, document credentials/permissions prerequisites and actual limits.

## 6. Poor connectivity and silent citizens (Extension 05)
- Cache app shell and unfinished draft in IndexedDB; minimize sensitive local content and apply retention/cleanup.
- Maintain outbox records (client UUID, session/draft revision, pending submission key, attachments, payload, retry state). Offline edits stay local and visibly pending.
- If citizen confirms a previously reviewed draft offline, queue the confirmed revision, then validate schema and identity upon reconnect; if revision/schema changed, ask for updated confirmation instead of registering stale data.
- Reattempt on reconnection/app reopen, bounded retry/backoff and manual retry. Persist stable UUID across refreshes; do not invent a grievance ID while offline.
- Sync attachments safely with deduplication; clean unnecessary local copies after acknowledged sync. Display failed/pending/synced distinctly.
- IVR and WhatsApp resume server-persisted conversation; don't depend on local browser cache for channel recovery.
- Piyush schedules missing-detail/feedback reminders and urgent silent cases for human attention. Your adapters deliver those events, your UI presents outstanding requests. Never infer consent/close from silence.

## 7. Citizen updates, feedback and dispute
Piyush creates DB-backed notification events for registration, assignment, progress, expected/actual delay, reported resolution, reopen/escalation and closure. Implement channel delivery with preferred language/channel, stable event key, delivery status callback, retry-safe adapter, minimal safe content. Distinguish queued/sent/delivered/failed/simulated; never assert real dispatch from mock.

At private feedback URL, authenticate/validate token through server. Present complaint summary and permitted redacted resolution evidence. Choices:
- Yes — explicitly resolved. Backend rechecks open tasks, policy and evidence; show actual outcome.
- No — still unresolved. Allow comments and capture current condition image with time/GPS consent; backend reopens the same grievance and escalates.
- Add clarification/evidence — submit to original report. Informational cases need not require photos absent policy.
Handle expired/invalid token, repeated feedback, offline retry and unauthorized lookup. Report feedback under individual grievance even when incident shared; never implicitly confirm all linked citizens.

## 8. Integration contract with Piyush
Exact routes below mirror PROJECT_CONTEXT suggestions and must be agreed with the real repo; additional endpoints/fields are proposals. Do not hard-code incompatible contracts.

| Method and route | Your use | Core responsibility |
|---|---|---|
| POST /api/intake/messages | Send normalized input | Persist, validate, agent extraction, questions and revision |
| GET /api/intake/sessions/{id} | Resume authorized draft | Ownership and session summary |
| POST /api/intake/sessions/{id}/confirm | Explicit confirm plus UUID/revision | Revalidate policy/schema, idempotent registration, decision |
| POST /api/channels/ivr/webhook | Telephony event | Arjan adapter invokes core service |
| POST /api/channels/whatsapp/webhook | WhatsApp event | Arjan adapter invokes core service |
| GET /api/categories | Active category/schema display if needed | Versioned authorized metadata |
| GET /api/grievances/{id} | Private tracking | Redacted authorized case/timeline |
| POST /api/grievances/{id}/evidence | Before/current evidence | Secure storage, metadata, checks |
| POST /api/feedback/{token} | Confirm/dispute | Token and state guards, reopen/escalation |
| Additional: private list, attachment upload, feedback preview, identity linking | Agree early with core owner | Authenticated schemas and scopes |

Example normalized input (illustrative):
```json
{"session_id":"SESSION-DEMO-1","channel":"whatsapp","message_id":"provider-123","language":"mr","text":"पाणी तीन दिवसांपासून येत नाही","attachments":[]}
```
Backend response should expose citizen-safe response text, draft, missing_fields, schema_version, revision, confirmation readiness and correlation_id. Confirm accepts reviewed revision, schema version and client_submission_id; returns grievance reference and server status, or structured correction/retry response. Core returns permissions and validation errors; client cannot bypass them. Agree draft attachment staging and sync formats before coding.

## 9. Handoffs and development order
**Milestone 0 — contracts:** With Piyush agree auth, sessions, normalized message and attachment shape, confirm and tracking contracts, preferred channels and outbox interface. With Shweta agree shared UI theme, route boundaries and public CTA links.
**Milestone 1 — web happy path:** Build chat, full draft confirmation, tracking with mock API fixtures; connect real backend as soon as available.
**Milestone 2 — channel parity:** Build IVR and WhatsApp adapter tests with mock provider data; integrate real speech if available.
**Milestone 3 — reliability:** Implement offline sync, resume, signed feedback link interaction, evidence capture, notifications and provider error handling.
**Milestone 4 — end-to-end:** Test multilingual input, dynamic schema, duplicate citizens, sensitive status, informational answer/feedback, dispute and offline recovery. Record demo.
Use independent feature branch (suggestion: feature/citizen-channels); avoid editing Piyush's shared models directly. Provide mock payloads to Shweta and a short README for mock/real integration setup.

## 10. Acceptance tests / definition of done
- [ ] Marathi, Hindi and English text and voice work end-to-end, with complete summary and explicit confirmation.
- [ ] Missing fields are targeted; wrong data is corrigible; dynamic required field introduced mid-session triggers reconfirmation.
- [ ] Website shows secure grievance ID and timeline, never another citizen's private report.
- [ ] Two citizens reporting same issue receive independent references; one retry with same UUID does not create new report.
- [ ] IVR interrupted after one turn resumes after identity verification. Ambiguous yes/no does not submit.
- [ ] WhatsApp duplicate message callback does not create duplicate ticket; verified webhook rejects untrusted request.
- [ ] Offline confirmed draft syncs once after reconnection; unconfirmed/silent draft is not secretly submitted.
- [ ] Camera/GPS denied still allows alternatives; invalid upload shows error.
- [ ] Routine municipal response shows citations; explicit resolution feedback is distinct from submit confirmation.
- [ ] Dispute with current evidence retains original reference; backend response shows escalation.
- [ ] Notifications in preferred language show actual vs simulated delivery and retries.
- [ ] Injection text is sent as untrusted complaint content; legitimate grievance continues, unauthorized command blocked by core.
- [ ] No secrets/PII in browser logs, public views or trace snippets; all integration limitations documented.

**Deliverables:** working citizen routes, reusable chat/confirmation/tracking/feedback, PWA/offline queue, channel adapters and mock simulators, multilingual/voice flows, adapters README, automated tests and demo walkthrough. Do not mark real integrations complete if only simulated.
