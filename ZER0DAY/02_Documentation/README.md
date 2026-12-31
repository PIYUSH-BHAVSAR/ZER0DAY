# Intelligent Agentic Grievance Redressal System

**Team ZER0DAY · HackFusion 4.0**  
Piyush Bhavsar, Arjan Pathan and Shweta Kidile

## What we built

- **Citizen access.** Nanded Citizen Connect offers multilingual guided reporting, review before confirmation, private tracking and feedback. The backend also exposes Sarvam IVR and Meta WhatsApp adapters. The PWA stores local drafts and can retry confirmed submissions when a connection returns.
- **Two knowledge bases.** Historical grievance retrieval suggests precedents and context for staff. Municipal document retrieval supplies cited service guidance from approved PDFs and reviewed page text.
- **Decision and execution.** The backend validates model proposals against active category policy, confidence and scope. It routes sensitive or uncertain cases for human review. Eligible cases can create linked incidents, work orders and queued updates. A source-backed information response can follow the citizen feedback flow.
- **Staff and public views.** Department and reviewer queues, admin policy and escalation views, super-admin operations and trace references, and a public projection with restricted records excluded.

## Architecture

React 19, TypeScript and Vite serve the citizen, staff and public web surfaces. FastAPI, Pydantic and SQLAlchemy implement one API and service layer. PostgreSQL 16 with pgvector holds policy, cases, incident and work-order state, audit/outbox and retrieval data. Alembic applies schema changes. APScheduler runs periodic SLA, reminders and configured delivery work. Supabase supplies web identity. Gemini and Groq provide model capabilities through the configured provider paths. Langfuse is optional at runtime.

[Architecture diagram](Architecture_Diagram.png) · [Project overview](Project_Overview.pdf) · [Generated OpenAPI](../01_Source_Code/Other_Files/contracts/openapi.json)

## Seven mandatory extensions

| Extension | What to demonstrate | Boundaries |
| --- | --- | --- |
| 01 · Live policy and schema | Validate and apply a category rule in Admin Policies. Show the next draft using the active version and a stale confirmation requiring review again. | The editor supports defined required fields, SLA, priority, department and secondary categories. Arbitrary new fields and full policy migration/rollback scenarios need separate verification. |
| 02 · Adversarial input | Use synthetic unsafe proposals and restricted categories. Show server-side schema, category, confidence, precedence and task validation and the review outcome. | These are bounded safeguards. The full prompt-injection challenge, including retention and audit of the legitimate report, needs a live demonstration. |
| 03 · Department dependencies | Create a dependent work order, test blocked start, approve prerequisite completion and attempt a return transfer that would create a loop. | Actual department authority is enforced by the API. External department dispatch is simulated. |
| 04 · Field verification | Submit repair evidence with location and capture time. Compare the result with reused or mismatched evidence and review the verification decision. | GPS, time and similarity are evidence signals. The app has no device attestation. |
| 05 · Silence and poor connectivity | Keep a local draft offline, retry a confirmed draft after reconnect and observe reminder or human-attention jobs on stale cases or drafts. | Silence leaves closure unconfirmed. Delivery needs a configured provider. Live IVR reconnect needs provider testing. |
| 06 · Recurring hotspots | Create or replay distinct public-eligible incidents in one area and category, with a prior incident closed. Compare with duplicate reports on the same incident. | The hotspot endpoint returns a generic inspection hypothesis. Site-specific diagnosis and preventive dispatch remain open. |
| 07 · SLA and disputes | Use seeded history and a demo clock to demonstrate a pre-breach warning, bounded escalation and human intervention. Dispute an eligible resolution and verify the original reference is retained. | Requires eligible role grants and case state. External notifications depend on configuration. |

[Acceptance steps and expected outcomes](../04_Test_Cases/Test_Cases.pdf) · [Synthetic scenarios](../04_Test_Cases/Sample_Test_Data/Scenarios.json)

## Run and evaluate

[Docker backend deployment](../06_Setup_Instructions/Backend_Docker_Deployment.md) · [Vercel frontend deployment](../06_Setup_Instructions/Frontend_Vercel_Deployment.md)

Follow [installation](../06_Setup_Instructions/Installation_Guide.md) and the [environment reference](../06_Setup_Instructions/Environment_Configuration.md). The [demo notes](../03_Demo/README.md) describe the recorded walkthrough and the completion checks for judging. Use a disposable database for integration tests and synthetic reports for all shared recordings and traces. Provider-dependent flows need evaluator access to a running environment or private credentials shared securely.

This is a hackathon prototype. Live telephony, WhatsApp delivery, identity, AI and approved external trace sharing require provider setup. Default staff fixture screens show synthetic data. Demo channels and business dispatch simulate real departments. The package contains dependency manifests and lockfiles. Package managers fetch dependencies during setup.

## Submission links

| Item | Link |
| --- | --- |
| GitHub | [ZER0DAY submission folder on main](https://github.com/PIYUSH-BHAVSAR/hackfusion/tree/main/ZER0DAY) |
| Deployed frontend | `<paste the public Vercel frontend HTTPS URL>` · [Vercel guide](../06_Setup_Instructions/Frontend_Vercel_Deployment.md) |
| Deployed backend | `<paste the public Docker backend HTTPS origin>` · [Docker guide](../06_Setup_Instructions/Backend_Docker_Deployment.md) |
| Demo video | [Packaged MP4 (3:27)](../03_Demo/ZER0DAY_HackFusion_Demo.mp4) · `<paste a hosted viewing URL if available>` |
| Presentation | [Packaged PowerPoint](../05_Presentation/Project_Presentation.pptx) · `<paste hosted slide URL if available>` |
| Sanitized Langfuse trace | [Public synthetic policy-gate trace](https://cloud.langfuse.com/project/cmy961sfc01ruad0jxbcyp6rw/traces/d11b8c5faa4bebfac00c613800cb627b) |
| Organizer form | [HackFusion 4.0 submission form](https://forms.gle/a76dW7s59TbABTX4A) |

