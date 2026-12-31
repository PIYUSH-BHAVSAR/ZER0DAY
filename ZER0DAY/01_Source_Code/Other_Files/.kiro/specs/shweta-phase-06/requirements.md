# Phase 06 Requirements — Public Website and Transparency Dashboard (concise)

Owner: Shweta Kidile · Branch: feature/shweta · Scope: public feature only.

## In scope (routes preserved, stubs replaced)
- `/` — responsive landing page: hero with "Your concerns. Our collective responsibility." headline, File Grievance / Track Grievance CTAs → `/citizen`, Explore Transparency CTA → `/transparency`, how-it-works (5 steps), platform features (8 citizen-friendly capabilities), communication channels (web available → `/citizen`, IVR/WhatsApp labeled "Demonstration only"), FAQ (9 questions reflecting actual prototype), AI + human oversight section, responsive header with mobile nav and language selector (en/hi/mr), richer footer with disclaimer.
- `/transparency` — full dashboard: PublicMetrics (total public grievances ≠ incidents ≠ work orders; total open/resolved/closed; avg resolution days; SLA compliance with denominator; last updated; reporting period; unknown metrics stay "—"), department performance table (name, public count, resolved, closed, avg resolution, SLA compliance when available), resolution trends SVG bar chart + table alternative, broad-area public hotspot visualization (SVG schematic, no private coordinates, never sensitive locations).
- `/public/issues` — enhanced directory: PublicIssueCard and table toggle, search + category + department + status + broadArea + date range + sort filters, pagination, loading/empty/error/retry states.
- Language switcher (en/hi/mr) on the public site only; translations cover nav, CTAs, landing text, status labels, filters, FAQ, loading/error messages; fallback to English for missing keys; language stored in localStorage key `hackfusion-lang`; does not modify Arjan's translation files.
- Privacy: public contracts extend the existing PII allowlist to also exclude grievanceRef/incidentRef/workOrderRef/privateTrackingId/exactLat/exactLng/evidenceUrl/officerNote/agentTrace; frontend defensively projects only allowed fields; sensitive/identity-hiding records excluded from fixtures and asserted in tests; no fetch-and-hide pattern.

## Acceptance criteria (selected)
- WHEN language is set to hi THEN navigation labels render in Hindi text; WHEN a key is missing THEN English fallback renders.
- WHEN mock data loads THEN grievance count and incident count are shown as separate metric cards.
- WHEN resolved/closed are both shown THEN resolved ≠ closed and labels are distinct.
- WHEN SLA compliance denominator is unknown THEN the metric renders "—".
- WHEN privacy regression payload is tested THEN prohibited fields (`phone`, `email`, `exactLat`, `exactLng`, `evidenceUrl`, `privateTrackingId`, `grievanceRef`, `incidentRef`) are not present in any rendered public HTML.
- WHEN IVR/WhatsApp channels are shown THEN each is labeled "Demonstration only" or "Not configured", never with a real phone number or link.
- WHEN real adapters are called THEN every new method throws "pending backend contract … never falls back to mock data".
- WHEN filters produce no results THEN an empty state renders without an error.
- WHEN verification runs THEN tsc, eslint, vitest (125 prior + new tests), vite build all exit 0.

## Out of scope
Citizen chatbot / submission / private tracking (Arjan), Leaflet/tile maps, Phase 07.
