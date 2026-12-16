# Homepage composition — 2 December 2026

Requested: adapt the Headroom visual progression and motion to Tacivora while using concrete product descriptions. The change concerns the public homepage, not the software interface.

The opening now uses a compact white navigation pill, a flat blue field and dossier cards. A sticky gray section follows Atelier Lumière through scattered information, source comparison and a reviewed handover. Steps can also be selected using buttons; reduced motion shows the complete dossier without the long sticky sequence.

The three feature panels cover source inspection, reviewed instructions and assigned actions. The last two have local presentation controls, with no API calls or external writes. The existing source tabs and passages, opposing connector marquees, four walkthrough scenes and seven screenshot slides are retained. The matrix uses the full width and settles after filling. Long source/chapter animations have pause controls. The original logo geometry is retained in a blue homepage-only asset. Original software assets are unchanged.

Files: `public/landing-reference.js`, `public/landing-reference.css`, `public/brand/tacivora-mark-blue.svg`, the homepage enhancement hooks in `landing-tour.js`, the pause control in `landing-value.js`, and the finite matrix sequence in `landing-matrix.js`. The source entry references the new stylesheet. Prepared releases preserve the current complete application shell; do not replace them with a generic marketing build.

Prepare: `node scripts/prepare-reference-landing.mjs`.

Verify: `node tests/landing-reference.browser.mjs`. Set `TACIVORA_TEST_ROOT` for a hosted URL and `TACIVORA_QA_DIR` for screenshots/results. Checks cover three scroll phases, source tabs and keyboard navigation, source expansion, local relecture/assignment controls, matrix sources and Escape, four chapters, photo controls, navigation, demo opening, missing images, reduced motion, console/network errors and baseline hashes.

Baseline: production `https://910a0698.tacivora.pages.dev`, assembled under `artifacts/blue-landing-release/site`. Initial preview `https://836c28bd.tacivora.pages.dev` passed at 1440/768/390 pixels. 493 baseline files outside the homepage and its three enhancement scripts remain byte-identical, including the account and software bundles.

The new motion borrows the reference's progression, not its proprietary implementation or precise choreography. Existing backend/provider functionality is unchanged.

Published to `https://www.tacivora.com` using production deployment `https://647fc8c9.tacivora.pages.dev`. The full interaction suite passed against the public domain at 1440/768/390 pixels, with zero page or same-origin network errors. The last CSS-only pass harmonizes chapter controls and restores full-width thumbnail images. Compact checks also cover 320×740, 390×744, 1440×768 and 768×900, verifying visible story controls and connector placement. QA artifacts are under `artifacts/reference-landing-production-qa` and `artifacts/reference-landing-compact-production-qa`.
