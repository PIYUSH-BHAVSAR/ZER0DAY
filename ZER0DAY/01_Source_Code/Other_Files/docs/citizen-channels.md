# Citizen channels | Arjan

## Local IVR and WhatsApp walkthrough

Set `APP_ENV=development`, `CHANNEL_SIMULATORS_ENABLED=true` and `MOCK_INTEGRATIONS=true` in the root .env and restart the backend. Use a seeded development database. In Swagger, authorize with a Supabase citizen token (guest sign-in works). Simulators derive identity from that token. Use synthetic data. The endpoints simulate normalized callbacks and return replies directly to the test client.

1. Choose `ivr` or `whatsapp` for `{channel}`. POST to `/api/channels/simulate/{channel}/webhook` with the JSON below. Save `draft.session_id`.

   ```json
   {"message_id":"demo-1","language":"en","text":"Large pothole near the school"}
   ```

2. Repeat with the returned `session_id` and a fresh message ID per answer. In offline mode send one answer per turn in order, for example `Demo Ward`, `Nanded`, `urgent`, then `C001` (synthetic road category). Use the same ID and content for a retry. GET `/api/channels/simulate/{channel}/sessions/{id}` to reconnect.
3. For evidence, POST raw PNG, JPEG or PDF bytes with matching Content-Type to `/api/intake/sessions/{id}/attachments?channel={channel}`. Use the returned `attachment_id` in the next turn's `attachments` array. An attachment-only turn works. Each draft accepts five staged files up to 5 MiB each. Files stay in private local storage. Compose uses a named volume. File signatures are checked at upload. Evidence analysis belongs to milestone 12.
4. Review the returned draft. After explicit approval, POST to `/api/channels/simulate/{channel}/sessions/{id}/confirm` with the current revision, schema_version, a new UUID for client_submission_id and confirmed set to true. This creates a real database record even in development. Save the first receipt privately. Retries return the reference and omit the secret.

## Recorded speech

Set `SARVAM_API_KEY` in the root .env and `MOCK_INTEGRATIONS=false` for real speech and model requests. Configure the intake LLM too. Use `SARVAM_STT_MODEL`, `SARVAM_TTS_MODEL` and optionally `SARVAM_TTS_SPEAKER` to override the defaults. Send a short clip (up to 30 seconds) as `audio_base64` with `audio_type` set to audio/wav, audio/ogg or audio/mpeg in place of text. Choose en, hi or mr and set `speak_reply=true` to request a WAV response. Transcription failure returns 503 before saving a turn. Speech generation failure returns the saved draft and text with speech_status set to unavailable.

## Provider handoff

The IVR and WhatsApp settings reserve credentials for provider enrollment. Live delivery needs a provisioned number or WhatsApp sender, provider signature verification and verified sender mapping. The simulator paths accept citizen bearer tokens and are development-only. Keep them disabled in deployed environments.
## Phase 03 | Conversational intake

This is a development simulation. The only published FastAPI route is still GET /api/health. The guest UI does not call private HTTP endpoints and never falls back to fixtures in real mode. No municipal report, OTP or external notification is sent.

### Try the journey

Use the local setup below and open /citizen/chat. Use synthetic examples only. The language selector supports English, Hindi and Marathi.

| First message | First reply from citizen | Next reply |
| --- | --- | --- |
| No water supply | Demo Square | Two days |
| Damaged road | Near the demo library | Deep pothole |
| Garbage collection missed | Example Colony | Since Monday |

The mock chooses deterministic scenarios from keywords. Other descriptions ask for a locality. These fixtures do not represent municipal policy or language understanding. The client follows the returned draft, prompts and readiness.

1. **Collecting** — answer the current question. Return Home and choose Resume draft to continue in the same runtime. Start conversation asks before discarding unfinished work. Abandoned responses cannot replace the new draft.
2. **Contact** — skip for manual tracking or choose mobile (WhatsApp, SMS, voice) or email. Indian mobile numbers accept ten digits with optional +91. Validation checks format only. Consent starts unchecked and resets on destination or channel changes. Without consent the saved preference is manual with no phone or email. With consent the mock marks the chosen destination unverified. The profile selector is a separate preview.
3. **Review** — check the listed fields and masked preference. Edit information offers individual corrections or a new contact choice. Try changing a water description to road damage to trigger new questions. Each saved change advances the mock revision and requires review again.
4. **Submitting** — only Confirm and submit grievance calls confirmGrievance. The request binds the reviewed revision and schema to one submission UUID. While the outcome is uncertain the UI blocks edits and replacement submissions. Retry sends the identical payload. Identical replays return the original receipt. Changed session, revision or schema under an accepted key is a conflict.
5. **Registered** — the simulated receipt displays the API reference, status, timestamp and recovery code. Copy tracking details only on a trusted device because this explicitly writes to the system clipboard. Track grievance opens /citizen/track and uses the current runtime receipt. Only a navigation flag passes through browser history. To test manual access, enter the reference and code separately. Save both before starting another report. Reloading destroys the mock data, including newly created records, even if the code was copied.

### Failure scenarios

- Send `/network-error` to fail a text turn. Retry the same message or edit it.
- Begin with `/retry No water` to simulate losing the first response after the mock creates the case. Retry to receive the original reference and recovery code.
- Begin with `/stale No water` to change the mock schema at first confirmation. The app retrieves the latest session and requires another explicit confirmation. The v2 label is a synthetic test value only.

### Proposed changes for Piyush

- Authorize guest creation, resumption and private access server-side. Publish the canonical citizen-safe draft and dynamic display fields. The local Session.review_fields list contains key, localized label, optional display_value and editability. Hidden internal fields are never enumerated for review.
- Agree on revision-checked sendMessage updates. The proposal adds optional update with revision, schema_version and either field (the corrected value is in text) or contact (a separate ContactPreferences object with a fixed text marker). Contact values are excluded from the conversation transcript and description. Session.contact and Session.verification are separate from draft. Define consent recording, withdrawal, contact verification and retention rules before enabling real collection.
- Atomically revalidate readiness, schema, versioned preferences and revision, deduplicate by submission UUID and return a stable receipt with submitted_at and secure access. Agree on stale conflicts, retry outcomes, credential issuance and private tracking authorization. No backend schemas changed.

## Phase 02.1 | Guest-first access

Open /citizen/ and choose Report a grievance or Start conversation. A guest needs no registration, phone or email. The optional account route offers Continue as guest. Staff authentication remains mandatory and outside this feature.

- **Conversation** — send a first message with `session_id: null`. The mock returns an opaque runtime ID. Reuse it for later turns. Unknown session IDs fail. UUIDs identify sessions, messages and retries and grant no production authority. Resume draft works within the mounted citizen layout. Reloading clears the mock session.
- **Identity** — Piyush must issue and authorize real guest sessions, check ownership on every private operation and approve optional verified-account linking. A phone number or email alone proves no identity. Future WhatsApp and IVR channel identities need provider verification and explicit linking before cross-channel access.
- **Communication** — contact details are voluntary. Require separate consent and a verified destination before sending notifications. Default to manual tracking without outbound messages. Selecting a preview channel does not grant consent.

### Proposed local types

See [contracts.ts](../frontend/src/features/citizen/api/contracts.ts). These are proposals for Piyush, with no changes to canonical schemas.

| Type | Proposed fields or variants |
| --- | --- |
| GuestSession | Opaque session_id, channel, optional contact and optional backend verification |
| ContactPreferences | Optional phone and email, preferred_language (en, hi, mr), preferred_channel and explicit notification_consent boolean |
| NotificationChannel | whatsapp, sms, email, voice or manual |
| ContactVerification | Server-reported phone and email states independently, each unverified, pending or verified if present |
| TrackingAccess | recovery_code with a code, secure_link with a token, or verified_account using the shared authenticated session |

### Private tracking

A reference identifies a record. Access requires a separate credential or verified ownership. Home shows no case details. In development only, expand the examples on /citizen/track and try `DEMO-1042` with `SAMPLE-42` or `DEMO-1038` with `SAMPLE-38`. These public synthetic pairs simulate the interaction and provide no real security. Entering a mismatched pair, missing code, unsupported method or unknown reference fails with the same mock API error, INVALID_TRACKING_ACCESS. The form clears codes on submission and clears previous details on edits. Codes stay out of URLs, logs and persistent browser storage.

Mock confirmations return a separate demo_recovery_code, stable on identical retries. Pass it to `getGrievance(id, {method: "recovery_code", recovery_code: code})`. The secure link and verified account variants await backend support. HTTP tracking rejects with TRACKING_UNAVAILABLE before sending any request, including when passed a demo code.

Agree with Piyush on server-issued recovery codes and secure links, credential exchange, expiry, revocation, retry limits, authorized account access, consent recording and withdrawal, and contact verification. Real guest chat and private tracking remain unavailable in the UI until those interfaces exist.

## Phase 01 API proposal

Arjan owns citizen input, draft review, private tracking, feedback and channel delivery adapters. This phase supplies TypeScript calls and an in-memory fixture. Voice, camera, location capture, offline sync, IVR, WhatsApp and delivery providers are deferred.

**Verified in source** — [FastAPI router](../backend/app/api/router.py) and [OpenAPI](../contracts/openapi.json) expose only `GET /api/health` returning `{"status":"ok"}`. There are no published citizen DTOs or authentication utilities. Use synthetic data only.

**Pending backend integration** — all seven rows below are proposals. Import named functions from [citizenApi.ts](../frontend/src/features/citizen/api/citizenApi.ts). [Local types](../frontend/src/features/citizen/api/contracts.ts) are provisional.

| Function | Proposed request | Example result |
| --- | --- | --- |
| sendMessage(payload) | POST /api/intake/messages | Session below |
| getSession(id) | GET /api/intake/sessions/{id} | Latest session |
| confirmGrievance(id, payload) | POST /api/intake/sessions/{id}/confirm | Receipt below |
| getCategories() | GET /api/categories | `{"items":["Water Supply","Road damage","Garbage collection","Other"],"page":1,"page_size":4,"total":4,"simulated":true}` |
| getGrievance(id, access) | GET /api/grievances/{id} after backend authorization (blocked) | Private detail below |
| submitEvidence(id, payload) | POST /api/grievances/{id}/evidence with `{"attachment_id":"demo-file"}` | `{"accepted":true,"simulated":true}` |
| submitFeedback(token, payload) | POST /api/feedback/{token} with `{"resolved":false,"comment":"Still dry"}` | `{"accepted":true,"simulated":true}` |

## Run locally

Use the existing frontend. From the repository root run `cd frontend` and `npm ci`. Set these public values in frontend/.env.local and restart `npm run dev` after changes.

```dotenv
VITE_USE_MOCK_API=true
VITE_API_BASE_URL=http://localhost:8000/api
```

- Development with the flag set to true needs no backend or base URL. All fixture successes carry `simulated: true`. Reloading clears sessions and cases. No municipal registration, upload or feedback delivery occurs.
- Set the flag to false or omit it for the shared HTTP client. Production builds exclude mock mode. Include /api once in the base URL. Compose already uses /api through its proxy. No automatic fallback to fixtures. Never put secrets into VITE variables.
- Run `npm test -- src/features/citizen` to exercise both modes without a server. HTTP tests intercept fetch. Use `npm run lint` and `npm run build` for frontend checks.

## Simulated walkthrough

Use en (English), hi (Hindi) or mr (Marathi) and web, ivr or whatsapp. The Phase 02 fixture answers in the language of each message. Send null for a new mock session. Generate a distinct message UUID per turn and preserve it and the payload on retry.

```json
{"session_id":null,"message_id":"19a5a791-394c-49ce-b5d8-b0ba9e41c11b","channel":"web","language":"en","text":"No water","attachments":[]}
```

The first response includes a session ID, a description, a suggested category and missing_fields containing location and duration. Answer both prompts with new message IDs and the returned session ID. Choosing manual tracking advances the example to revision 4. Confirm only after review using the actual values returned.

```json
{"confirmed":true,"revision":4,"schema_version":"v1","client_submission_id":"b86d1398-e4b6-490d-b81a-69b221daf4ee"}
```

A simulated receipt includes grievance_id, submitted_at, demo_recovery_code, status, message and simulated. Tracking returns a citizen-safe case, for example the following synthetic record.

```json
{"grievance_id":"DEMO-GRV-001","description":"No water","category":"Water Supply","department":null,"status":"registered","timeline":[{"event_id":"registration-DEMO-GRV-001","occurred_at":"<server time>","status":"registered"}],"simulated":true}
```

## Errors and access

Calls reject with CitizenApiError. Example proposed backend envelope follows.

```json
{"code":"VALIDATION_ERROR","message":"Required information is missing.","fields":["location"],"correlation_id":"demo-request-2","retryable":false}
```

The client also accepts field-to-message maps and retains HTTP status when available. Invalid success bodies produce INVALID_RESPONSE. Missing configuration produces CONFIG_ERROR. Unstructured HTTP failures produce HTTP_ERROR. Test NETWORK_ERROR with mock text `/network-error` and VALIDATION_ERROR with blank text. Avoid logging bodies, private identifiers or feedback links.

The shared client currently supplies no authentication headers. Session IDs and tracking IDs confer no access. FastAPI must verify identity and ownership for each private operation and validate scoped, expiring feedback tokens. Mock mode simulates a recovery-code check only.

## Agreements needed

- **Piyush** — confirm auth and session creation, exact routes, private grievance list, status values, attachment staging/upload, feedback token scope and replay, notification events and delivery outcomes. Publish OpenAPI and fixtures including errors. Resolve [API review](api.md) differences before integration. Phase 01 uses response_text, ready_for_confirmation and string "v1" where the review suggests assistant_message, ready_to_confirm and numeric versions. Confirm draft shape, receipt timestamps and correlation IDs, pending responses and explicit confirmed flag.
- **Shweta** — confirm /citizen prefix, shared theme, public site link, shared API client and authentication/session utilities. Coordinate transport changes with Piyush and Arjan.

## Phase 02 | Nanded Citizen Connect

This is an unofficial HackFusion prototype. The existing shared router mounts the [citizen routes](../frontend/src/features/citizen/routes.tsx) under one CitizenLayout. The header contains the language selector and desktop navigation. On smaller screens the four main links move to the bottom. Citizen styles are scoped under the feature. Original artwork is illustrative.

| Path | What to try |
| --- | --- |
| /citizen or /citizen/ | Open quick services, resume the current draft, open secure tracking or get help. |
| /citizen/login | Choose Continue as guest, or try a synthetic 10-digit Indian mobile number in development mock mode. Input validation runs locally. No number is submitted, no OTP is issued and no identity is established. The phone form is development-only. |
| /citizen/chat | Send synthetic text, return home and resume. Use /network-error to test failure and Retry. An unchanged retry reuses the message UUID. A new grievance prompts before discarding unfinished work. Microphone, camera and files are disabled. |
| /citizen/track | Use a simulated reference and matching recovery code from the examples above. |
| /citizen/profile | Change language, preview notification choices, read privacy and help information, or access the sign-in foundation. No notification is sent. |

Use the local environment and npm commands above. Open http://localhost:5173/citizen/ after starting Vite. Run `npm test`, `npm run lint` and `npm run build` from frontend. The build includes TypeScript checks.

English, Hindi and Marathi labels are local dictionaries. The page language and new chat messages follow the selected language. Only the language code is saved in localStorage under `citizen.language`. Chat and unsent text survive navigation inside the citizen layout. Leaving that layout or reloading clears the visible conversation. The mock API retains its own in-memory fixtures until reload. No real citizen data should be entered.

Development mock mode uses the existing sendMessage and getGrievance functions, with a short simulated delay for loading feedback. The two sample cases are independent of registration. Real mode and production builds disable chat and private lookup while guest authorization is pending. No HTTP fallback to fixtures exists. Piyush must publish authenticated contracts and ownership checks, including a private list. Shweta and Arjan must integrate the shared session before enabling private actions.

### Installation and verification

The citizen layout adds the manifest and Apple touch icon while mounted and removes both on exit. The manifest starts at /citizen/ with the same scope, standalone display and embedded 192 and 512 pixel PNGs with maskable support. The trailing slash keeps the scope separate from sibling routes. Use the slash URL when testing installation. The production host must serve the existing SPA entry for citizen deep links and serve static assets with their correct content types.

Use HTTPS in production and localhost for local testing. A phone accessing a development machine over plain HTTP on a LAN may lack secure-context APIs. Installation support and prompts vary by browser and device. Phase 02 was online only; Phase 08 below adds a citizen-scoped service worker and local draft storage.

1. On a supported desktop or Android browser, open /citizen/ and inspect the manifest, icon previews and scope in developer tools. When the browser offers installation, use Install app on Home or Profile, or the browser's own install menu.
2. On iOS, open the same page in Safari, choose Share, then Add to Home Screen.
3. Launch from the installed icon. Check standalone display, navigation, safe areas and absence of repeated prompts. Confirm that private data is absent from browser storage. Uninstall the test copy afterwards.

Headless Chromium checked the manifest and simulated prompt handling. Native desktop and mobile installation, standalone launch and real Safari behavior still require device verification. No shared configuration edits were made. The shared development navigation remains above the citizen header. Hiding it on citizen pages and retiring the shared placeholder test would require Shweta's coordination and approval for frontend/src/App.tsx and frontend/tests/routes.test.tsx.

## Phase 04 | Voice, photos and location

On the citizen chat composer, the microphone starts only when clicked. Recording has a 30 second limit, stop and cancel controls, an audio preview and a Transcribe action. In mock speech mode, a simulated transcript for the selected language is placed in the editable text field. The citizen reviews and sends it manually. The speaker button on assistant messages uses browser speech synthesis in mock mode and has a stop control. MediaRecorder selects a supported MIME type and releases microphone tracks on stop, cancel and unmount.

The camera control opens mobile capture where available. Choose files provides a normal picker. Up to three JPEG, PNG or WebP files of at most 5 MB each can be previewed and removed. The mock creates `SIM-` attachment metadata references. Files and previews stay in runtime memory, and object URLs are released. This is a simulation of staging. No evidence bytes are sent to a server. Server side MIME, size, content, authorization and private storage validation remain required.

Share location requests one GPS fix after a click. The citizen can remove it. Accuracy and device timestamp are shown as device supplied metadata and are not evidence of authenticity. Manual locality remains available through the existing text conversation. GPS does not satisfy a required field automatically. When mock media or location is sent after review, the intake revision changes and a fresh review is required.

Real speech needs the local development configuration below until shared guest authorization exists. The backend example reserves `SARVAM_API_KEY` and it stays server side. The frontend language mapping follows Sarvam's published `en-IN`, `hi-IN` and `mr-IN` values. Real mode never falls back to mock audio. Recording and photos require secure browser contexts and physical device testing remains pending. Test denial and unsupported APIs by blocking microphone or location permission in browser settings. Use sample content only.

## Phase 04.1 | Optional Sarvam speech

Set `VITE_SPEECH_MODE=mock` for the existing simulated transcript and browser speech, or `VITE_SPEECH_MODE=sarvam` for the FastAPI speech endpoints. Speech mode is independent of `VITE_USE_MOCK_API=true`, so the grievance workflow can remain simulated during local speech testing. Production builds never enable mock speech. Text entry and explicit send/review remain available after any speech error. Recording now stops at 30 seconds; the client sends its duration, while Sarvam also rejects clips over its REST limit.

For **local development only**, set `APP_ENV=development`, `SPEECH_LOCAL_DEV_ENABLED=true`, `SARVAM_API_KEY` in the server environment, and `CORS_ORIGINS=http://localhost:5173` (or `http://127.0.0.1:5173`). Run FastAPI bound to `127.0.0.1`, not a public interface. Set `VITE_API_BASE_URL=http://127.0.0.1:8000/api` in the frontend. The two Arjan channel routes are `POST /api/speech/transcribe` (raw audio body, `Content-Type`, `X-Language-Code`, `X-Audio-Duration-Seconds`; returns `transcript` and `language_code`) and `POST /api/speech/synthesize` (JSON `text`, `language_code`; returns `audio/wav`). Uploads are capped at 3 MB, TTS text at 2,500 characters, and access at six requests per loopback client per minute. The endpoints reject non-loopback clients, non-loopback server binding, other browser origins, or non-development mode. They require a shared authenticated guest authorization integration before any public use; no shared router or schema files were changed here. The local-only routes are excluded from the shared OpenAPI artifact until that authorization and contract are approved.

The adapter uses Saaras v4 `transcribe` and Bulbul v4 Flash. No speaker is selected; the model default is used. The [official TTS REST guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api) documents `language_code` in the request, so the provider call uses it rather than `target_language_code`. The provider key stays server-side. TTS receives only the selected assistant reply and blocks replies containing likely recovery codes or contact data. Generated audio is cached in memory for repeated replies, with stop and object URL cleanup. Provider calls are never retried automatically. No paid smoke test has been run.

## Phase 05 | Private tracking detail

The development mock now has six separately credentialed examples: `DEMO-1001` registered, `DEMO-1038` assigned, `DEMO-1042` in progress, `DEMO-1002` overdue, `DEMO-1003` escalated, and `DEMO-1004` resolved. Expand **Demo references and recovery codes** on `/citizen/track` to see each synthetic pair. A fresh simulated submission starts at registered with one registration event; the mock does not invent an assignment or completion. These examples do not represent municipal actions.

After a matching reference and recovery code, the page displays the citizen-safe description, category, department, priority, original registration time, current deadline, relative time or overdue indicator, escalation level, chronological events, department updates, information requests and evidence metadata. The relative indicator only compares the supplied deadline with the browser clock; status, deadline, escalation and SLA policy remain backend decisions. Missing optional fields show as unavailable or remain hidden. Only supplied events appear in the timeline. Citations render only when supplied in the authorized response; no demo citation is asserted as official. English, Hindi and Marathi labels follow the selected language.

The recovery code is cleared from the form after lookup and held only in page memory for **Refresh status**. Editing either credential immediately clears private details and invalidates any pending response. A failed refresh clears the old details and shows an error. Codes are never placed in URLs or localStorage. The HTTP citizen API still rejects every private tracking request before network access, including reference-only and demo-code attempts.

**Backend handoff:** Piyush must provide an authenticated private lookup with verified ownership or scoped recovery-code exchange, credential expiry/revocation and rate limits, and a reviewed citizen-safe DTO for the displayed fields. The server must decide status, deadline, priority, escalation level, timeline visibility, update/evidence redaction and municipal citations. Arjan's local `Grievance` type is a mock proposal, not a shared API schema. Real tracking remains disabled until that contract and authorization are available.

## Phase 08 | Offline citizen PWA

The production citizen layout registers `/citizen/sw.js` with `/citizen/` scope. The worker caches the static citizen shell and hashed `/assets/` files in `hackfusion-citizen-shell-v1`. It falls back to that shell for the known citizen routes during a navigation network failure. It does not intercept or cache `/api/`, authentication, speech, private tracking, staff or public routes. The cache version in the worker must be advanced when releasing a changed shell. The manifest, icons and installation UI remain as before. The worker is not registered by the Vite development build; test it with a production build and preview server.

When the citizen enters complaint text or selects media, the page offers **Save on this device** after a shared-device privacy notice. No draft content is written to IndexedDB before this opt-in. The citizen-only database stores a local UUID, complaint text, selected language, allowlisted draft fields, known revision/schema, selected photo files and their original client metadata, consented GPS metadata, recorded audio, and creation/modification times. It excludes contact preferences, session IDs, recovery codes, receipts, tracking responses and API keys. The local draft can be resumed or deleted. Resuming restores the selected content for review; it does not restore an authorized backend session. Browser storage is unencrypted, may be cleared by the browser, and remains visible to anyone using the same device profile until deleted.

The page shows online/offline, saved, pending, reconnecting, failed and review-needed states. Text entry, photo selection, GPS permission and local recording remain available offline. Speech provider requests, chat requests, tracking lookups and other backend operations do not run offline; visible tracking details are cleared on disconnection. The page never creates an offline grievance reference or a transcript. In development mock mode, a previously validated and explicitly confirmed draft can be queued with its original `client_submission_id`, revision and schema. A queue entry is persisted once and can be cancelled only before its first sync attempt. On reconnection while the same in-memory mock session exists, the client checks `getSession`, compares revision/schema and replays `confirmGrievance` with the original UUID. Replay can recover an uncertain receipt even when the session no longer reports confirmation readiness. A changed draft requires fresh review and confirmation. Requests have at most three sync attempts; uncertain outcomes retain the UUID. Successful sync removes the local draft and queue entry and displays the mock receipt as simulated.

After an app restart, the current mock backend loses its in-memory session. A persisted queue is therefore shown as needing review and is not automatically submitted. Real production synchronization is blocked until Piyush supplies guest reauthorization, authorized evidence staging and a reviewed idempotent confirmation contract. No background sync API is required; synchronization is attempted while the app is open, including after an online event. Without those backend interfaces, the app cannot promise that an interrupted real submission was registered or safely resume it after restart.
