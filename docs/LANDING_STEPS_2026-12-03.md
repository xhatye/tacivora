# Four-step landing refinement — 3 December 2026

## Accepted direction

The user rejected the broader narrative preview except the new hero title and the dossier-scale headings. Preserve the existing heterogeneous landing presentation: the video, AI chapter, animated source comparisons, matrix, screenshot gallery and footer. Focus the redesign on “Comment fonctionne Tacivora ?”. Keep the existing photographic and screenshot assets for now; image replacement is explicitly deferred.

## Implementation

`public/landing-steps.js` imports the preserved landing installer and replaces only the four overview cards. `public/landing-steps.css` scopes its changes to `.pv-home.hi-refined`.

- Four columns on desktop, two on tablet and one on phones. Each visual is square; photographs use `object-fit: cover`, while the phone screenshot keeps its natural aspect ratio inside a device frame.
- Text sits below the visual. Grid subrows align titles and descriptions without stretching the image area or padding short headings to a fixed height.
- The saved consigne has a purpose-drawn document/pencil icon and exactly one small confirmation mark.
- The action panel uses distinct paperclip/document, calendar/clock and person/assignment icons. None uses the confirmation check mark.
- The review panel uses a document/magnifier symbol and a ring representing the existing 7 validées / 3 à relire / 0 sources à vérifier example. No fabricated performance chart.
- Hero copy retains the accepted absence/reprise wording, and the three dossier-scale headings from the prior preview are retained.

All icons are original code-native SVG drawings. The three photos and the light mobile screenshot are unchanged. The full narrative preview, its new AI photos and its replacement story sequence are not loaded.

## Release

`scripts/prepare-landing-steps.mjs` starts from `artifacts/pricing-distinction-release/site`, the current production baseline, and prepares `artifacts/landing-steps-preview/site`. All 503 baseline files except the homepage HTML entry remain byte-identical. Two new presentation files are added. This is a review preview, with a no-index directive, not a production replacement.

Preview URL: `https://50c4568c.tacivora.pages.dev` (alias `https://landing-steps.tacivora.pages.dev`). The new section is at `/#fonctionnement`.

## Verification

`tests/landing-steps.browser.mjs` checks 1440, 1120, 768 and 390px layouts, square proportions, photo fitting, overlay containment, icon identity, a single save check, the four animated chapters and AI video, three source tabs and source dialogs, reduced motion, dark system preference and horizontal overflow. The minimum checked text contrast is 5.37:1. Existing photography and application assets remain unchanged. Reports and screenshots are in the local and hosted `landing-steps` QA artifact directories.

Final hosted checks pass at 1440/768/390px, including the four animated chapters, video element, connector tabs and source dialogs. No page errors, overlay overflow or text contrast failures were found. Cloudflare confirms that the production deployment remains `78a1b5bf`; this candidate has only been deployed to the `landing-steps` preview branch.
