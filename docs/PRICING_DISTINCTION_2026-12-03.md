# Distinct pricing cards — 3 December 2026

The user requested stronger differentiation between Essentiel and Équipe and replacement of both generic line icons.

Essentiel keeps its white surface and blue button. Équipe uses a solid #0047FF surface, white copy and a white button with blue text. Solid blue avoids varying contrast behind the content. Both icons are original scalable SVG illustrations: a reviewed individual dossier and a set of connected dossiers, with layered paper and subtle depth. They are decorative backgrounds on the existing icon containers; the previous decorative SVGs are hidden. There are no text or application logic changes.

Assets: `public/brand/offer-essentiel.svg`, `public/brand/offer-equipe.svg`. Presentation: `public/public-theme.css`. Mobile cards stack below 600px and retain full descriptions, plan names and readable limits.

Run `node scripts/prepare-pricing-distinction.mjs`. The complete release in `artifacts/pricing-distinction-release/site` starts from `artifacts/secondary-theme-release/site`. It preserves 484 files byte for byte, all JavaScript files and all HTML bodies. Other HTML head edits only change the public stylesheet cache version. Two new SVG assets are added.

`tests/pricing-distinction.browser.mjs` verifies 1440/768/390px widths, white/blue card inversion, both icon responses, price preservation, normal and hovered text contrast, keyboard focus, the comparison anchor, dark OS preferences, page errors and horizontal overflow. The minimum observed text contrast is 6.18:1. Local screenshots are in `artifacts/pricing-distinction-qa`.

Hosted preview `https://3756ce3a.tacivora.pages.dev` passed all three widths. Production deployment `https://78a1b5bf.tacivora.pages.dev` was published to `https://www.tacivora.com`. Hosted reports are saved in `artifacts/pricing-distinction-preview-qa` and `artifacts/pricing-distinction-production-qa`.
