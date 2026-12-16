# Unified landing palette — 2 December 2026

User approved electric-blue opening/closing, white/light-gray explanatory surfaces, preserving existing photos, animated scenes, matrix and product screenshots. The main requested change was color consistency. Application appearance and behavior remain unchanged.

Source: `public/landing-blue.css`, scoped to `.pv-home.pv-site`; linked in the source `index.html`. The CSS uses #0047FF for the hero, team-trial and final/footer wrapper; white product cards on #F4F5F7; matching blue actions and accessible footer text. Photography, logos, screenshot pixels and semantic statuses are preserved. Connector marquees stop for reduced motion.

Release preparation: `node scripts/prepare-blue-landing.mjs`. Baseline is the complete `artifacts/onboarding-simple-release/site`, confirmed against Cloudflare production b6d51ac3 before preparation. This avoids rebuilding the divergent marketing source and preserves the latest software bundles. New release: `artifacts/blue-landing-release/site`. 495 baseline files other than the homepage are byte-identical; only index.html and the added stylesheet differ. Do not use an older baseline for future releases.

Checks: existing `tests/cohesion.browser.mjs` passed against the prepared palette at 1440/390px: four photos, four animated chapters, four matrix rows, three source tabs and source expansion, both connector marquees, no horizontal overflow or page errors. Focused `tests/landing-blue.browser.mjs` verifies blue/neutral surfaces, footer contrast, seven screenshots, reduced motion and unchanged software shell. QA: `artifacts/blue-landing-qa`; final tested preview https://fb39af9d.tacivora.pages.dev.

Published to the existing Cloudflare Pages project `tacivora`, production branch `main`: https://910a0698.tacivora.pages.dev, custom domain https://www.tacivora.com. Previous production: https://b6d51ac3.tacivora.pages.dev. No backend, Worker, account, provider, billing or data changes.

Live check command: `$env:TACIVORA_TEST_ROOT='https://www.tacivora.com'; $env:TACIVORA_QA_DIR='artifacts/blue-landing-production-qa'; node tests/landing-blue.browser.mjs`.
