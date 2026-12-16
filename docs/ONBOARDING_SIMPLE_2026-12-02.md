# Simplified discovery — 2 December 2026

User decision: remove all per-section first-visit presentation pages for now. Sections must open their actual contents immediately. Retain the existing spotlight guided tour, automatic first-use start, skip/remember behavior and manual sidebar relaunch. Do not introduce replacement section welcome screens without a new request.

Removed `SectionGuide.tsx`, its isolated stylesheet, App wrapper, top-bar discovery button and the tour-active callback/state used only to coordinate that wrapper. The tour no longer waits for a section welcome screen to disappear. Existing account/cabinet setup, AI authorization, consent and legal access controls remain unchanged.

Validation: `npx tsc --noEmit`; `node tests/onboarding-simple.browser.mjs`. Fresh browser storage has no section-welcome or tour-complete keys. All four desktop/mobile/theme configurations verify automatic spotlight, first two real page targets, direct access to ten sections, skipped-tour persistence, and sidebar relaunch. One configuration also completes all 15 tour steps. No page JavaScript errors observed. Screenshots/results: `artifacts/onboarding-simple-qa`.

Existing `tests/discovery.browser.mjs` section-welcome expectations are updated to direct navigation; its historical public-page checks were not rerun as part of this focused change.

Workspace build: `artifacts/onboarding-simple-build`; complete prepared release: `artifacts/onboarding-simple-release/site`; previous baseline: `artifacts/dossier-tabs-release/site`. Public marketing and backend services are preserved. Future workspace releases should use the new complete release as their baseline.

Published deployment: https://b6d51ac3.tacivora.pages.dev, served at https://www.tacivora.com.
