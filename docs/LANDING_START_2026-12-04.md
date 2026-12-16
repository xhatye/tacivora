# Compact getting-started section — 4 December 2026

**Rejected preview history.** The user rejected this two-column treatment, its decorative arrows and moving text. Replaced by `docs/LANDING_REVEAL_2026-12-04.md`. Do not reapply the composition described below.

## Review proposal

The user requests a compact getting-started addition with an electric cobalt background and a pinned visual that changes as the page scrolls. This candidate adds a single blue panel before the existing team-trial section, without replacing the accepted landing content.

Heading: “Comment démarrer avec votre cabinet ?” Three short stages explain choosing the scope of a first dossier, retaining the existing document/email/accounting tools, and testing the three roles together. The CTA links to the existing `/pilote` page. No numeric time savings, customer quotations or automatic integration behavior is invented. Provider images reuse the established real SharePoint, OneDrive, Gmail and Pennylane files.

## Behavior

On screens wider than 700px and taller than 640px, the 520px panel pins 104px below the viewport top. There is only 540px of additional native scroll travel for the three stages; the panel then releases. Backward scrolling reverses the sequence. No scroll wheel or touch gesture is intercepted, and no document scroll lock is used. Stage buttons also navigate the native scroll position; arrow keys and Home/End work.

On small or short viewports, and when reduced motion is requested, pinning and the extra scroll distance are removed. Three accessible pressed-state buttons let the visitor switch content. Reduced motion also removes the entry animation and dossier movement. Hidden scenes and copy use native `hidden` attributes, with only the active scene exposed. Scrolling does not trigger live announcements. The scroll listener is passive, frame-coalesced, and scene work runs only near the viewport. Observers and event handlers are cleaned up when the homepage is removed.

The visuals are native HTML/CSS and an inline document symbol; no generated bitmap is needed for this interface sequence. The background uses #0047FF with cobalt lighting and the existing fine noise texture. The rest of the site retains the approved theme and animations.

## Files and preservation

- `public/landing-start.js`: imports the current accepted homepage installer and appends the section.
- `public/landing-start.css`: scoped presentation and responsive/motion fallbacks.
- `scripts/prepare-landing-start.mjs`: copies `artifacts/auth-facade-release/site` to `artifacts/landing-start-preview/site`, adds the two files, updates the homepage installer reference and adds homepage noindex metadata for this preview.
- All 507 baseline files except the homepage entry are preserved byte for byte, including the newly approved login/signup image.
- `tests/landing-start.browser.mjs`: verifies fixed coordinates through all stages, natural release, reverse scrolling, manual/keyboard controls, mobile fallback, reduced motion, logos and containment. Preserved sections are checked for presence.

Review preview: https://aab2e7aa.tacivora.pages.dev/#premier-dossier (alias https://landing-start.tacivora.pages.dev).

Local checks pass at 1440, 1120, 768 and 390px. The pinned panel stays at the same viewport coordinate across all three stages, releases naturally and reverses correctly. Controls, reduced motion, provider images and containment pass without browser errors. The mobile panel is about 716px high with no added scroll distance. Screenshots: `artifacts/landing-start-qa/`.

Production remains d8adb553; the Pages API confirms that after publishing this review preview.

Hosted interaction checks pass at 1440/768/390px with no browser errors. The existing source-section regression also passes at 1440px, including all three source modes, scrolling logos and chapter logo persistence. Evidence: `artifacts/landing-start-hosted-qa/` and `artifacts/landing-start-source-regression-qa/`.
