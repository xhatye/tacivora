# Minimal almost-square dossier — 4 December 2026

Review preview: https://4b3a38f5.tacivora.pages.dev/#premier-dossier

The user rejected the wide composition, the cover appearing from nowhere, decorative papers, generated source image and crowded content. This revision keeps a single coherent dossier, with more vertical proportions, less text and regular inner margins.

## Visual and motion logic

The initial white dossier is already visible at 70% of its final size and labeled Atelier Lumière. The same surface stays centered, gently grows and turns cobalt. Its label fades in place before the final content reveals. No surrounding paper props, nested folder, portrait, raster illustration or decorative arrow is used.

The final dossier measures 440×462px on desktop, maintaining that ratio on mobile. Horizontal padding is 48px on desktop, 28px on mobile and 24px at the narrowest breakpoint. Content groups use reserved rows and regular gaps. All text stays fixed: only the independent cover changes size and color.

The section retains two title lines: “Commencez par un dossier.” and “Testez la reprise avec un collègue.” Inside the dossier there is only the client name, the instruction “Vérifier « Pièces à recevoir » dans la GED chaque vendredi.”, the text source “Procédure de collecte.pdf”, and the test question “Où trouver les pièces en attente ?”. The existing plain `/pilote` link remains outside.

The sticky composition is 660px high with 720px of extra native scrolling. Screens at most 760px high and reduced-motion mode show the completed section in normal flow. The CTA becomes focusable when revealed. Reverse scrolling and natural release are preserved.

## Verification and preservation

`scripts/prepare-landing-start.mjs` uses version `start-6` and the accepted auth-facade release as its base. All 507 baseline files except root index are byte-identical; only `landing-start.js` and `landing-start.css` are added. All generated start images are excluded. The preview has noindex metadata. Production remains d8adb553, verified after deployment through the Pages project API.

Local browser checks pass at 1440, 1120, 768, 390 and 320px widths, and at 1120×650 / 390×650. They cover the initial white visible dossier, final cobalt surface, centered continuous growth, fixed text, almost-square proportions, minimum inner margins, reverse scrolling, release, reduced-motion fallback, CTA focusability and containment. No browser errors. Screenshots were inspected at desktop and mobile sizes.

Hosted checks also pass at 1440/390px with no browser errors. Evidence: `artifacts/landing-square-qa/`, `artifacts/landing-square-short-qa/`, `artifacts/landing-square-hosted-qa/` and the preservation proof at `artifacts/landing-start-preview/preservation.json`.
