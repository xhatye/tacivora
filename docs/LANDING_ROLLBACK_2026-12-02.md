# Restore original homepage — 2 December 2026

User request: undo all recent landing changes and return to the base site, keeping only the new blue logo.

Restored complete baseline: `artifacts/onboarding-simple-release/site`, the production release b6d51ac3 before both the electric-blue palette and Headroom-inspired composition. Output: `artifacts/base-logo-rollback-release/site`. It contains exactly the same files as the baseline. All 495 files except `brand/tacivora-symbol.svg` are byte-identical; that existing asset now contains the new blue logo. No application, account, backend or provider changes are included.

Reproduce with `node scripts/prepare-base-logo-rollback.mjs`. The `--restore-source` option also restores the three original homepage enhancement scripts, removes the two rejected stylesheet references from `index.html`, and updates the source logo. Inactive redesign artifacts are retained for history and are not included in the restored deployment.

The local byte comparison is recorded in `artifacts/base-logo-rollback-release/checks.json`. Browser verification uses the existing `tests/cohesion.browser.mjs` against the public domain, with screenshots under `artifacts/base-logo-rollback-production-qa`.

Published to `https://www.tacivora.com` as production deployment `https://39a01566.tacivora.pages.dev`. Direct live comparisons confirmed the homepage HTML, all three original enhancement scripts and the retained logo exactly match the prepared restoration.
