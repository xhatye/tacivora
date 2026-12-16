# Landing source section and login visual proposal — 3 December 2026

## Scope

Review preview based on the accepted four-step candidate `50c4568c`. Production remains `78a1b5bf`. No software, authentication screen, pricing or legal content change.

The source section keeps its existing two scrolling connector rows, three examples, source expansion, keyboard selection and automatic switching. The large tab pills become three underlined text choices: “La réponse”, “La date à vérifier”, “Les sources”. The repetitive left-hand explanation and numbered benefits are hidden; the original nodes remain for the existing installer. The connector wall stays visible in its own column. On smaller screens it appears above the examples.

Date cards use the full available column, with the uncertainty notice alongside on desktop. Quotations appear side by side where space permits. Source action rows use the full width. Nested question boxes and excessive minimum heights are removed. Source titles and quotations use dark text; tested text contrast is at least 5.45:1 across the three examples.

The top navigation matches #EFEFEF. Footer QR and mobile-demo label frames are removed, the QR image's internal quiet zone is retained, and “Le guide” is raised beside it. The AI chapter uses the same real provider files as the existing connector wall alongside SharePoint, OneDrive, Pennylane and Gmail. Logos survive chapter transitions. The term “IA” remains unchanged: the user asked for an opinion on “agent IA”, not its application.

## Files and preservation

- `public/landing-sources.js` imports the accepted `landing-steps.js` installer and adds the targeted presentation changes.
- `public/landing-sources.css` scopes all overrides to `.pv-home.lc-refined`.
- `scripts/prepare-landing-sources.mjs` copies `artifacts/landing-steps-preview/site` to `artifacts/landing-sources-preview/site`, adds the two presentation files and proposed image, and changes only the root HTML entry.
- `artifacts/landing-sources-preview/preservation.json` verifies all 505 baseline files except the root HTML entry byte for byte. Login and signup pages are unchanged.
- `tests/landing-sources.browser.mjs` checks responsive layouts, source modes and expansion, text contrast, scrolling logos and reduced motion, logo persistence, gray navigation, footer changes, overflow and browser errors.

## Separate AI image proposal

The user selected “Proposer un visuel IA”. This image is a proposal only and is **not applied to login or signup**.

![Proposed luminous blue abstract glass image](../public/brand/auth-blue-proposal.webp)

Saved web asset: `C:/Users/eytha/Documents/Codex/2026-10-27/referenced-chatgpt-conversation-this-is-an/work/tacivora/public/brand/auth-blue-proposal.webp`

Original PNG: `C:/Users/eytha/Documents/Codex/2026-10-27/referenced-chatgpt-conversation-this-is-an/work/tacivora/artifacts/auth-blue-proposal/original.png`

Generated with the built-in image tool, opaque background, original 1122 × 1402 pixels. Converted to WebP at quality 0.9 without resizing or semantic editing. The WebP is 91,126 bytes. No external reference image was used.

Final generation prompt:

> Create a brand-new premium abstract architectural photograph for the login and signup side panel of Tacivora, a French professional accounting software. Portrait 4:5 composition. A close-up of three broad, gently curved translucent glass planes, with soft natural daylight refracting through their edges. Refined luminous electric cobalt blue centered on brand color #0047FF, balanced with soft icy blue and near-white light at the top. Lower third transitions naturally into a rich clear cobalt blue, leaving a quiet darker blue area where white HTML text will later be added. Elegant material realism, fine satin glass surface, subtle caustic light, wide smooth gradients, soft shadows, contemporary European architectural photography. Professional, calm, precise and airy; the forms should feel tangible and sculptural rather than like a generic technology wallpaper. Simple asymmetrical composition with large uninterrupted areas and only a few flowing edges. No words, no letters, no logos, no text, no humans, no spheres, no wires, no dashboards, no science-fiction neon, no saturated purple, no black background, no watermarks. The result should harmonize with white cards, #EFEFEF pages and #0047FF buttons. Create only the background image, no website mockup.

## Verification

Local browser verification passed at 1440, 1120, 768 and 390px. Evidence is in `artifacts/landing-sources-qa/`.

Published review preview: https://e58b52e7.tacivora.pages.dev (alias https://landing-sources.tacivora.pages.dev). Hosted verification passed at 1440, 768 and 390px with no browser errors, overflow or contrast failures; evidence is in `artifacts/landing-sources-hosted-qa/`. The preserved four-card layout, four animated chapters, video and source interactions passed the existing `landing-steps.browser.mjs` regression at 1440px; evidence is in `artifacts/landing-sources-regression-qa/`.

After the preview deployment, the Pages project API confirms canonical production is still https://78a1b5bf.tacivora.pages.dev on branch `main`, status `success`.
