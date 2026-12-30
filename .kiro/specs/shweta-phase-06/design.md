# Phase 06 Design — Public Website and Transparency Dashboard (concise)

Extends `frontend/src/features/public/` only. Phase 01–05 patterns reused.

## Key decisions
- i18n: local `utils/i18n.ts` exports `useTranslation()` hook reading `localStorage["hackfusion-lang"]` (default "en"); dictionaries in `utils/translations.ts`; Arjan's files are untouched.
- PublicLayout rewrites the existing `components/PublicLayout.tsx` (always Shweta-owned); adds mobile nav (hamburger + drawer) and language selector inline.
- Contracts: existing `PublicIssue`/`PublicStatistics`/`PublicApi` retained + new types added; PII prohibited-fields list extended with 7 more fields.
- Mock adapter: new methods added to the existing `mockAdapter` object; `resetMockPublicStore()` exported for tests.
- Real adapter: existing method stubs + new pending-contract rejections naming proposed endpoints.
- Privacy: `PublicIssue` type intentionally omits all prohibited fields at the type level, so they can't appear in fixtures without a type error. Defensive `sanitizePublicIssue()` util strips prohibited fields from any object before render.
- SVG hotspot map: same approach as Phase 05 (HotspotsPage) — schematic ward grid, synthetic coordinates, no Leaflet.
- Phase 01 existing test expectations are preserved exactly; new Phase 06 tests are additive.
