# One dossier and a concrete takeover check — 4 December 2026

The user rejected the nested-folder metaphor and the generic third column about three participants. The section now depicts one client dossier, Atelier Lumière, containing an instruction and its source. Its final reveal is a concrete question to ask the colleague who will resume the dossier.

## Content

The headline reads “Commencez par un dossier.” then “Vérifiez qu’un collègue peut le reprendre.” The blue folder is the dossier itself, titled “Atelier Lumière”. Inside it:

- Instruction: “Chaque vendredi, vérifier les pièces en attente dans la GED, sous « Pièces à recevoir ».”
- Supporting document: “Procédure de collecte.pdf”, with the previously generated paper/document cutout.
- Takeover check: “Où trouver les pièces en attente ?” The colleague should retrieve the instruction and open its source.

The trial therefore has a concrete criterion rather than an unexplained requirement for three participants. The question and instruction refer to the same dossier and the same missing-pieces situation. The note that documents/accounting tools remain in place and the existing `/pilote` link are retained.

## Visual logic

There is exactly one folder silhouette. The small folder icon is removed from both the introduction and the expanded folder. The `start-client.webp` file is removed from public and excluded from the preview. The initial decorative papers remain; the single blue cover grows from the center, then reveals its instruction, source and test question by opacity. No visible text or text parent scales, translates or rotates. No arrows, portrait, people image, role diagram or generic participant grid is added.

The document illustration is the existing `public/brand/start-source.webp` (16,760 bytes), used without regeneration. Its original PNG and prompt are recorded in `docs/LANDING_ILLUSTRATED_START_2026-12-04.md`. The image preparation helper now processes only that source document. The generated folder/portrait originals remain solely as historical artifacts, not deployed images.

The single blue folder stays 350px high on desktop, 364px on mobile, inside the existing fixed 600px composition. The instruction is presented as a white note, with the source beside it and the concrete takeover question below. Short-screen and reduced-motion fallbacks are retained.

## Preservation and verification

`scripts/prepare-landing-start.mjs` references version `start-5`, adds the two presentation files and the one source image, excludes the rejected folder/portrait assets, and preserves all 507 baseline files except root index byte for byte. It remains a review preview, with noindex metadata. Production remains d8adb553.

Local checks pass at 1440/1120/768/390px. They verify the absence of the nested folder, portrait and participant grid, the source image, dossier/consigne/question coherence, fixed text coordinates, reverse scrolling and natural release, reduced motion and containment. No browser errors. Evidence: `artifacts/landing-single-dossier-qa/`.

Published review preview: https://81efa98d.tacivora.pages.dev/#premier-dossier (alias https://landing-start.tacivora.pages.dev). Final hosted checks pass at 1440/390px with no browser errors; evidence is in `artifacts/landing-single-dossier-hosted-qa/`. Both rejected image assets are absent from the deployment directory. The Pages API confirms production remains d8adb553.
