# Headroom composition adapted to Tacivora

Review URL: https://e4a85adc.tacivora.pages.dev/#premier-dossier

The user rejected the isolated white-to-blue folder and explicitly requested a much closer reproduction of the supplied Headroom section, using Tacivora information. The live public `https://headroom.com/#edge` section and all seven supplied screenshots were examined. Its public robots file allows the homepage. Original capture and computed states are saved in `capture/headroom-reference/`.

## Matching the reference

The section starts with a 5×3 grid of white skeleton cards. The first title appears. The middle cell itself turns cobalt and grows, keeping its center fixed, while the other fourteen cards fade. Three icon rows appear in the blue card. The first title fades to .3 as the second appears, then the final caption and trial link reveal. Native scrolling reverses and releases the composition. There is no folder silhouette or unrelated object appearing from outside the grid.

At 1440×1000, the reference has a 720×328px grid, 12px gaps and 134×101px initial cells. The Tacivora grid matches those dimensions. The final Tacivora card is 288×216px, allowing 24px horizontal margins and 14px row text. The reference's final card is approximately 228×171px. This deliberate size difference retains the user's requested breathing room. Text is a separate stationary layer and reveals only after the cover finishes growing, preserving the user's request to avoid moving/scaling text. The reference transforms its text with the card; that behavior is deliberately not copied.

The two lines are “Commencez par un dossier.” and “Puis passez la main.” The card reads “VOTRE PREMIER ESSAI”, “Un dossier client”, “Une consigne et sa source”, “Un collègue qui reprend”. Original native SVG document, paperclip and person icons distinguish the three rows. The third item is one colleague taking over, not an unexplained requirement for three participants. The caption defines the test: “retrouver quoi faire sans devoir vous appeler.”

Only Tacivora's existing Mona Sans, #0047FF cobalt and #EFEFEF gray are used. No Headroom code, logos, text, image, font or external dependency is included. No portrait, decorative bitmap, nested folder, carousel tabs, scroll prompt or arrow is added.

## Responsive behavior

The desktop sticky composition is at most 760px high, below the existing navbar, with 120svh of additional native scroll. It remains more compact than Headroom's full-viewport/260svh section. Mobile crops only the outer decorative columns while keeping the blue card, its 24px inner padding and three rows readable. At 320px width, padding is 20px. Title and card text never reflow as progress changes. Reduced-motion mode and screens <=760px high show the completed section in normal document flow.

## Verification

`tests/landing-start.browser.mjs` measures nine progress positions. It checks that the initial cover exactly occupies the center grid slot, the card center stays fixed, growth and color precede content, the first title dims and second reveals, and every text node retains its coordinates and dimensions. It also checks native release/reverse, reduced motion, link focusability, three distinct icons, regular margins, single-line row copy, no overflow, no reference-domain request and no browser errors.

Local checks pass at 1440/1120/768/390/320×1000, 390×844, and 1120/390×650. Desktop initial/middle/final and mobile final screenshots were visually inspected against the reference. Evidence is in `artifacts/landing-grid-qa/`, `artifacts/landing-grid-mobile-qa/` and `artifacts/landing-grid-short-qa/`.

`scripts/prepare-landing-start.mjs` references `start-7`. Its preservation proof confirms all 507 baseline files except root index are byte-identical. Only the two landing presentation files are added, and all three rejected generated start images remain excluded. Existing pages, pricing, source interactions, connectors, authentication and approved facade image are preserved.

Hosted checks pass at 1440/390px, including all nine progress states, shared-cell origin, fixed text, reverse/release, margins and static fallback. Evidence: `artifacts/landing-grid-hosted-qa/checks.json` and adjacent screenshots. Production remains `d8adb553`, verified through the Pages project API after deploying this preview.

## Completion audit

| Requirement | Evidence |
| --- | --- |
| Examine the actual reference and all seven supplied frames | Live `#edge` survey, rendered DOM and seven stage screenshots in `capture/headroom-reference/`; attachment images inspected directly |
| Use the reference's grid and one central card | 15 measured grid cells; initial cover bounds equal the real middle slot within 1px |
| Reproduce the progression | Nine measured stages prove title reveal, blue growth, fading surrounding cards, content, second title and caption |
| Adapt information to Tacivora | Three source-defined prerequisites for a first handover trial and a `/pilote` link; no Headroom copy or assets served |
| Keep text fixed and spacing readable | Every text node's box measured unchanged through scroll; 24px margins and 8px row gaps, 20px margins at 320px |
| Preserve previous exclusions | No arrow, generated portrait, nested folder, folder silhouette or bitmap in the section |
| Verify desktop/mobile and fallbacks | Five local widths, real mobile height, two short-screen sizes and two hosted widths; no browser errors or overflow |
| Deliver a reviewable result without changing accepted production | Published preview URL above; 507 baseline files preserved; canonical production unchanged |
