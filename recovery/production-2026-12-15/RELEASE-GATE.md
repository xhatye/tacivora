# Tacivora recovery release gate

**Blocked: do not merge to main, publish to production, or enable automatic production uploads from this draft.** PR #10 is a set of reviewable source patches against the dedicated recovery branch, not the complete release tree.

## Independent backups

- GitHub `main` was preserved at `19012cecf29c601cc7b4855abd2d27cb1649eaa5` on [backup/main-before-recovery-2026-12-16](https://github.com/xhatye/tacivora/tree/backup/main-before-recovery-2026-12-16). This is a source-history backup, not the live site.
- Cloudflare Pages project `tacivora` is serving successful production deployment `6e22ea24-5370-4ca4-a42a-1351a4303ecd` (December 15, 07:34 UTC). [Deployment reference](https://6e22ea24.tacivora.pages.dev). Keep that deployment and domain mapping. Verify it is still the production baseline immediately before release.
- Pages rollback does not revert Supabase functions, database changes, Clerk, Stripe, or the AI service. Record their immutable revisions separately and rehearse a compatible rollback in staging before any change.
  
## Before promoting a commit

1. Produce one reproducible source-build artifact from a clean checkout, with a record of source commit, dependency lock, assets and artifact hashes. Restore all public routes, the approved blue device landing, and the original dashboard; preserve auth redirects and essential security headers. Fix missing assets without copying compiled production bundles.
2. Materialize the reviewed source changes into the appropriate frontend and backend trees, rather than retargeting the patch archive. Verify frontend and deployed backend provenance independently; the deployed Supabase API is v75 and recovery source parity is not established.
3. Use a separate Clerk application, database, Stripe sandbox, and isolated AI configuration, with synthetic fixtures only. A Pages project named `tacivora-staging` exists but does not by itself prove separation. The connected Supabase project is production with no reported branches; the available Stripe context was live only. Never test checkout or mutating flows against those.
4. Sign in, sign out, switch allowed roles, verify workspace and citation behavior, rehearse backup/restore, validate AI proposal → review → apply, and exercise Stripe test checkout, cancel return and webhook effects. Compare the source-built desktop/mobile routes, pricing, demo and workspace with the approved version. The 299 passing recovered-backend tests and offline browser checks do not substitute for these staged tests.
5. After the approved artifact passes all gates, make a release PR to main (or convert this draft only once it contains the actual release tree). Preserve normal Git history; do not force-push. Verify the resulting main commit and deploy the exact staged artifact. Smoke test public routes and authorized non-destructive checks. On failure, stop further uploads, restore the pinned Pages deployment, verify the site, and use the separately rehearsed backend rollback if needed.

## Future automation

Keep the existing Direct Upload Pages project and DNS. It cannot be converted in place to native Git integration. Use [GitHub Actions with Wrangler](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) instead: validate PRs without deployment secrets, publish to isolated staging, and promote the same hashed artifact from protected main via an approved production environment. Initially use manual promotion from that environment; don't enable production automation until staging, secrets, and rollback rehearsal are proven. Follow [Cloudflare's Pages rollback procedure](https://developers.cloudflare.com/pages/configuration/rollbacks/) if needed. No production workflow is active as part of this draft.
