# Citizen channels | Arjan

## Phase 02.1 | Guest-first access

Open /citizen/ and choose Report a grievance or Start conversation. A guest needs no registration, phone or email. The optional account route offers Continue as guest. Staff authentication remains mandatory and outside this feature.

- **Conversation** — send a first message with `session_id: null`. The mock returns an opaque runtime ID. Reuse it for later turns. Unknown session IDs fail. UUIDs identify sessions, messages and retries and grant no production authority. Resume draft works within the mounted citizen layout. Reloading clears the mock session.
- **Identity** — Piyush must issue and authorize real guest sessions, check ownership on every private operation and approve optional verified-account linking. A phone number or email alone proves no identity. Future WhatsApp and IVR channel identities need provider verification and explicit linking before cross-channel access.
- **Communication** — contact details are voluntary. Require separate consent and a verified destination before sending notifications. Default to manual tracking without outbound messages. Selecting a preview channel does not grant consent. Conversational contact collection is deferred.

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

Mock confirmations return a separate demo_recovery_code, stable on identical retries. Pass it to `getGrievance(id, {method: "recovery_code", recovery_code: code})`. The UI does not submit grievances in this phase. The secure link and verified account variants await backend support. HTTP tracking rejects with TRACKING_UNAVAILABLE before sending any request, including when passed a demo code.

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
| getCategories() | GET /api/categories | `{"items":["Water Supply"],"page":1,"page_size":1,"total":1,"simulated":true}` |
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

The first turn returns a recoverable draft.

```json
{"session_id":"SESSION-DEMO-1","response_text":"Simulation: please provide your locality or nearest landmark.","draft":{"description":"No water","category":"Water Supply","location":null},"missing_fields":["location"],"schema_version":"v1","revision":1,"ready_for_confirmation":false,"correlation_id":"demo-request-1","simulated":true}
```

Send “Demo Square” with the returned session ID and a fresh message UUID. The fixture treats subsequent messages as location updates. Revision 2 has an empty missing_fields array and ready_for_confirmation set to true. Only the fixture assumes a water issue and asks for location. FastAPI controls real categories, draft fields, questions, schema versions and readiness.

After explicit review, confirm the exact revision and schema. Generate a submission UUID once and reuse the identical body for retries.

```json
{"confirmed":true,"revision":2,"schema_version":"v1","client_submission_id":"b86d1398-e4b6-490d-b81a-69b221daf4ee"}
```

An identical retry returns the same receipt. Reusing a successful key with changed input causes IDEMPOTENCY_CONFLICT. On STALE_DRAFT, retrieve and review the updated session and obtain fresh consent.

```json
{"grievance_id":"DEMO-GRV-001","status":"submitted","message":"Simulation only. No municipal registration occurred.","simulated":true}
```

Use the returned reference and separate mock recovery code for tracking. Only FastAPI can issue real IDs.

```json
{"grievance_id":"DEMO-GRV-001","description":"No water","category":"Water Supply","department":"Demo Water Department","status":"assigned","timeline":[],"simulated":true}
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
| /citizen/chat | Send synthetic text, return home and resume. Use /network-error to test failure and Retry. An unchanged retry reuses the message UUID. A new grievance clears the current chat. Microphone, camera and files are disabled. No confirmation action is available. |
| /citizen/track | Use a simulated reference and matching recovery code from the examples above. |
| /citizen/profile | Change language, preview notification choices, read privacy and help information, or access the sign-in foundation. No notification is sent. |

Use the local environment and npm commands above. Open http://localhost:5173/citizen/ after starting Vite. Run `npm test`, `npm run lint` and `npm run build` from frontend. The build includes TypeScript checks.

English, Hindi and Marathi labels are local dictionaries. The page language and new chat messages follow the selected language. Only the language code is saved in localStorage under `citizen.language`. Chat and unsent text survive navigation inside the citizen layout. Leaving that layout or reloading clears the visible conversation. The mock API retains its own in-memory fixtures until reload. No real citizen data should be entered.

Development mock mode uses the existing sendMessage and getGrievance functions, with a short simulated delay for loading feedback. The two sample cases are independent of registration. Real mode and production builds disable chat and private lookup while guest authorization is pending. No HTTP fallback to fixtures exists. Piyush must publish authenticated contracts and ownership checks, including a private list. Shweta and Arjan must integrate the shared session before enabling private actions.

### Installation and verification

The citizen layout adds the manifest and Apple touch icon while mounted and removes both on exit. The manifest starts at /citizen/ with the same scope, standalone display and embedded 192 and 512 pixel PNGs with maskable support. The trailing slash keeps the scope separate from sibling routes. Use the slash URL when testing installation. The production host must serve the existing SPA entry for citizen deep links and serve static assets with their correct content types.

Use HTTPS in production and localhost for local testing. A phone accessing a development machine over plain HTTP on a LAN may lack secure-context APIs. Installation support and prompts vary by browser and device. This phase is online only. There is no service worker, application cache, offline submission, IndexedDB or background sync.

1. On a supported desktop or Android browser, open /citizen/ and inspect the manifest, icon previews and scope in developer tools. When the browser offers installation, use Install app on Home or Profile, or the browser's own install menu.
2. On iOS, open the same page in Safari, choose Share, then Add to Home Screen.
3. Launch from the installed icon. Check standalone display, navigation, safe areas and absence of repeated prompts. Confirm that private data is absent from browser storage. Uninstall the test copy afterwards.

Headless Chromium checked the manifest and simulated prompt handling. Native desktop and mobile installation, standalone launch and real Safari behavior still require device verification. No shared configuration edits were made. The shared development navigation remains above the citizen header. Hiding it on citizen pages and retiring the shared placeholder test would require Shweta's coordination and approval for frontend/src/App.tsx and frontend/tests/routes.test.tsx.
