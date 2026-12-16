# Hosted integration status — 2026-12-16

**Release remains blocked.** These are read-only deployment/configuration checks, not successful hosted end-to-end tests.

| Gate | Verified evidence | Release requirement |
| --- | --- | --- |
| Clerk / Supabase | Captured production uses live Clerk and the production Supabase API. The only visible Supabase project has no isolated branches. The prior December 1 Cloudflare staging deployment responds with an Access gate; its frontend configuration and service isolation are unverified. | A verified non-production Clerk application and isolated database and Edge deployment. |
| AI / ontology | Current production Supabase `tacivora-api` v75 differs from a clean recovery build: 2 of 3 packaged files match, but the application bundle does not (hash prefixes `c873130d` vs `17e57020`). The recovery version changes model routing, consent, and public handlers. The same-project ontology preview function is closed. Source-mapped inputs for the AI Worker matched the checked recovery files, which does not establish parity for the Supabase API or prove a non-production AI path. | Reconcile intentional changes onto the active API contract. Verify model routing, review/apply, and fallback using only synthetic data and independently isolated provider configuration. |
| Stripe | The connected workspace exposes live mode only. No test checkout or webhook was invoked. | Independently verified Stripe sandbox and staging-only webhook tied to the isolated database. |
| Frontend | The previous local preview lacked nine public routes, and the original standard build targeted the wrong homepage. A scratch source-only unified review build now generates those routes with the recovered landing entry; it intentionally omits live provider configuration. | Preserve source-built route behavior, published assets, approved design, and production headers in a tested build from the exact release commit. |

No live sign-ins, payments, tenant reads, production database writes, or deployments were performed. Do not retry these tests against production. The Git backup and separately verified active Cloudflare rollback target are documented in [RELEASE-GATE.md](RELEASE-GATE.md).
