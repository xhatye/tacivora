# Production release procedure — configuration in progress

## Current safety boundary

- Production is Cloudflare Pages project `tacivora`, production branch `main`, public hostname https://www.tacivora.com. Last verified deployment before preparation: `008cd0d6-621c-4c31-a918-9fa7525ed129`.
- Staging is a separate project, `tacivora-staging`, branch `staging`, with Cloudflare Access. Never upload `artifacts/staging-release/site` to production.
- Production uses the existing Clerk instance and Supabase Edge API with a fixed Paris region parameter. Stripe, database, Worker, backups and monitoring are separate. No runtime secrets should be added to a frontend build, no database migrations or service changes are included here.
- The Pages Edit token already stored for staging is account-scoped and can technically affect production. It is not a project-scoped security boundary. Do not reuse it in a production release workflow; prefer a separately controlled credential and restrict who can change workflows. No production credential added during this preparation.

## Candidate generation (no release)

Workflow `.github/workflows/production-candidate.yml` builds a **review-only artifact**, not a deployment. It uses Codex's existing `scripts/build-workspace.mjs` and `scripts/prepare-workspace-release.mjs` with `site-baseline/`, preserves the public pages and production headers/routes, and checks the public baseline against read-only HTTP requests to www.tacivora.com. It recovers the public Clerk publishable key from the already-public compiled baseline and validates its hostname; validates the public Supabase Edge URL. No server secret or Cloudflare token is used by this workflow. If the baseline differs, stop and reconcile. The candidate artifact records its commit SHA and SHA-256 checksum. Initial CI commit: `d6cb2d6e8a12270a7edbc24aea90db98db65e38f`. Initial run #1 failed before dependency installation on the homepage byte comparison; no deployment attempted.

The candidate does not prove complete production parity: it checks sampled public files, structure and compiled public configuration, not authenticated production flows. The source React marketing entry remains unreconciled; full generic build may fail due to missing CSS. The isolated staging disables real integrations. Do not claim that a staging pass verifies production auth, billing or data access.

## Before enabling production publication

1. Confirm production candidate CI succeeds, confirm a representative staging test and record the exact approved source revision and artifact checksum. Candidate must be rebuilt from the same source revision tested on staging (except documented CI-only metadata).
2. Confirm GitHub Actions budget/quota and supported approval controls for this private repo. Do not enable a paid plan without owner approval. Do not assume GitHub environment required reviewers are available on the current plan.
3. Review any backend or schema changes separately. Verify production Clerk, Supabase and Stripe configuration by safe read-only checks and fictitious/sandbox tests; never create actual charges. For a frontend-only release leave all backend and DNS settings unchanged.
4. Implement a separate explicit release trigger with exact approved commit and checksum, no release on ordinary push. Separate credential, minimal permissions, artifact integrity check, no secret in code/logs. Restrict deployment to existing Pages project tacivora, branch main. User approval for configuring automation is NOT authorization for a production deployment. Record explicit approval for each release.
5. Immediately before publication read canonical production deployment ID; record it as rollback target. After authorized deployment check canonical deployment success and public homepage, demo and login route, response headers, asset load and relevant authenticated functional smoke tests using an authorized test account. Avoid mutating actual records or payments.
6. If the release is defective, use Cloudflare Pages > tacivora > Deployments > prior successful production deployment > Rollback to this deployment (or the Pages rollback API for that exact ID if authorized). Confirm canonical deployment and public checks. A Pages rollback restores the frontend only, not database or integration changes. Record the outcome and reconcile GitHub source before any subsequent deployment.

No production publication workflow or automatic rollback is enabled yet. No production publication has been authorized. No change was made to production services by this configuration.

## Baseline diagnostic — 1 December 2026

- Initial run [#1](https://github.com/xhatye/tacivora/actions/runs/46557286680) stopped at `Production baseline differs: /`. Logs verified. `.gitattributes` uses `* text=auto`, so line-ending normalization is a possible cause, not yet established.
- Diagnostic commit `ff6ef8d69bdbc1400d7b78b7e8408ac966bd2a6b` compares raw and CRLF-to-LF normalized hashes for the homepage, workspace shell and public AccountApp bundle, both on the official domain and deployment reference `008cd0d6`. It records sizes, referenced assets and first mismatch position (without dumping page content). Official mismatches beyond CRLF still block the build. No live release step exists.
- Diagnostic [run #2](https://github.com/xhatye/tacivora/actions/runs/46559913702) triggered; result pending when recorded. The existing staging workflow also runs on changes to this workflow; it targets staging only.
