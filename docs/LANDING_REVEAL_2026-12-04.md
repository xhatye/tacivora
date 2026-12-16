# Central folder reveal — 4 December 2026

## Direction and scope

The user rejected the first two-column blue getting-started panel as generic, objected to decorative arrows, and said the text must remain fixed during scrolling. Supplied sequential Headroom screenshots show a faint title, a blue central object growing, content appearing, and a second headline revealing. Use that motion rhythm as reference, not its copy or grid of identical cards.

The revised composition uses a gray #EFEFEF stage, two quiet printed sheets and one central cobalt folder silhouette. The first headline is “Commencez par un dossier.”; the second is “Préparez l’essai avec votre équipe.” The folder introduces a concrete first trial: a consigne and its source, the three people who transmit/review/resume, and the existing document/accounting tools. It links to `/pilote` with a plain underlined label. There are no decorative arrows, scroll hints, tabs, progress controls, orbit rings, tilted windows or changing carousel copy in this section.

## Animation and fixed text

The composition is 600px high with 720px of extra native scroll travel. It pins at 104px on desktop and 88px on phones, then releases normally. Mobile retains the scroll-driven reveal when the viewport is tall enough. There is no wheel/touch interception or scroll lock.

- 0–20%: first headline fades from gray to dark at a fixed coordinate.
- 13–62%: the blue cover emerges from the middle and grows. Only the SVG cover layer is scaled; the content is its untransformed sibling.
- 40–66%: second headline reveals in its reserved position.
- 64–93%: the folder heading, preparation row, team row and tools note appear by opacity only, after the cover has reached its full size.
- 90–99%: the plain CTA reveals and becomes focusable when clearly visible.

No visible text layer uses a transform or entrance keyframes. All content stays in the same DOM nodes, grid slots, font sizes and dimensions throughout the animation. No text replacement occurs on scroll. Reverse scrolling reverses opacity and cover growth. A passive scroll listener coalesces updates into animation frames; observations and listeners are cleaned up on route removal.

With reduced motion or viewport height <=700px, the whole final composition is shown in normal flow with no added scroll distance. The link is keyboard accessible; invisible CTA states are inert. Printed background sheets are decorative and hidden from assistive technology. Meaningful text is retained in semantic headings, an article and a definition list.

## Files and verification

The existing `public/landing-start.js` and `.css` now contain this revised version; `scripts/prepare-landing-start.mjs` references them as `start-2`. It copies the current approved production baseline `artifacts/auth-facade-release/site`. All 507 baseline files except root index are byte-identical. Only two presentation files are added; the index changes the installer and adds stylesheet/noindex metadata for preview only.

`tests/landing-start.browser.mjs` now tests the actual reveal requirements: no visible arrow characters or carousel controls; monotonic cover growth; text hidden until growth ends; identical title/content coordinates at seven scroll positions; no content/parent transform or text animation; unchanged text width after reveal; reverse scrolling and natural release; responsive containment; reduced motion and keyboard access. Local checks pass at 1440/1120/768/390px with no browser errors. Evidence: `artifacts/landing-reveal-qa/`.

Review preview: https://db4d690e.tacivora.pages.dev/#premier-dossier (alias https://landing-start.tacivora.pages.dev). Production remains d8adb553, confirmed through the Pages project API after deployment of this preview. The final composition also passes the hosted short-screen fallback check at 1120x650; evidence is in `artifacts/landing-reveal-short-qa/`.

Hosted reveal checks pass at 1440/768/390px with no browser errors: all seven sampled title/content positions stay fixed, only the cover scales, there are no visible arrows or carousel controls, reverse/release work and content fits. Evidence and screenshots: `artifacts/landing-reveal-hosted-qa/`.
