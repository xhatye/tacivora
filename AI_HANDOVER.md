# TACIVORA — AI technical handover

Snapshot: 30 November 2026. Read this first. This export is a working-tree snapshot, including uncommitted source, not a clean Git checkout. No application changes, tests invoking providers, deployment, migration or service changes were performed for this handover.

## 1. Purpose and current architecture

French knowledge-handover software for accounting firms: retain client-specific instructions, evidence, contacts, missing pieces, responsibilities and VAT deadlines when staff change. Business goal: a colleague can resume a dossier using reviewed instructions and traceable sources. Launch prices remain EUR 149/299 HT monthly; payment activation and legal-operator details require separate decisions. Do not enable charges or invent readiness/certifications.

Current production: `https://www.tacivora.com`. Hosting is **Cloudflare Pages (static frontend) → Supabase Edge Function (Express adapter) → private PostgreSQL**, with **Clerk** accounts. A separate **Cloudflare Worker** relays AI through its `AI` binding. Vercel/Netlify adapters and documentation remain for historical/optional paths; their presence does not make them the current frontend host.

Three execution modes:
- `/demo`: fictional browser-local data (`src/demo.ts`), no access to private cabinets.
- `/espace`: Clerk bearer token, shared server data and server-enforced membership/dossier access.
- Legacy local Express/SQLite (`server/index.mjs`, `server/app.mjs`, `server/store.mjs`): fictional development mode; not production authentication.

## 2. Stack and repository map

Node.js **24.x**, npm with `package-lock.json`, ESM; React 19, TypeScript 5.9, Vite 7, Express 5, PostgreSQL/pg, Deno-compatible Supabase Edge bundle, Wrangler/Cloudflare Worker runtime. CSS files (not Tailwind); Lucide icons, GSAP, Tiptap, dnd-kit, PDF.js/pdf-lib/pdf-parse/PDFKit, Mammoth, SheetJS/read-excel-file and postal-mime. Node test runner + Playwright. The handover exporter uses Node.js and Windows .NET ZIP support. Full runtime dependency versions are in §14 and the lockfile.

| Location | Purpose |
|---|---|
| `src/` | React screens, domain TypeScript, browser-local demo, CSS |
| `shared/` | Cross-runtime policy, evidence, matrix values, provider model definitions |
| `server/` | Local/cloud Express apps, permissions/store, feature routes, AI/connectors/billing/backups |
| `server/cloud-schema.sql` | Administrative, repeatable private schema initialization; not a data dump |
| `server/certs/supabase-ca.crt` | Public CA certificate for PostgreSQL TLS, not a private key |
| `server/generated/` | Omitted generated ESM; regenerate from `src/` with `npm run build:server` |
| `api/handler.mjs` | Historical Vercel adapter |
| `cloudflare/ai-relay.mjs`, `wrangler.toml` | Separate AI Worker (`tacivora-ai`), authenticated `/inference`, `AI` binding |
| `netlify/` | Legacy adapter/relay functions; optional paths, not the Pages frontend |
| `public/` | Real public assets/fonts/videos, connector logos and editable landing enhancement JS/CSS |
| `scripts/` | Dev/build, schema migration, release preparation, verification, operational utilities |
| `tests/` | Domain/API tests and browser scenarios; some require service configuration |
| `docs/` | Product/operations/privacy specifications and dated verification notes; older docs can be stale |
| `monitoring/`, `motion/` | Monitoring source and presentation rendering templates |
| `artifacts/`, `dist/`, `capture/`, `data/` | Generated releases/captures/local data; deliberately excluded |

## 3. Frontend and reusable components

`workspace.html` → `src/workspace-main.tsx` → lazy `AccountApp.tsx` → `App.tsx`. `AccountApp` handles public account routes, Clerk and demo bootstrap. `App` owns view/navigation/modal state, loads `State`, coordinates screens and mutation refreshes. Views are defined in `types.ts`; this is primarily state-driven navigation, not a new router framework. `index.html`/`src/main.tsx` are the general public-build entry.

Transport: `api.ts` selects browser demo or bearer-authenticated API; `hosted-api.ts` constructs Edge URLs with restrictive fetch options. The explicit `VITE_TACIVORA_EDGE_URL` define in `scripts/build-workspace.mjs` is essential: missing it previously returned HTML from `/api`, causing JSON parse failures for both Google and email sign-in. `workspace-main.tsx` canonicalizes apex account routes to `www`; current CORS origin is `https://www.tacivora.com`.

Reusable UI: `ui.tsx` (Brand/Button/headings/dialog primitives), `ProductIcon.tsx`, `WorkspaceIcons.tsx`, `WorkspaceAppearance.tsx`, `WorkspaceCreateMenu.tsx`, `SearchComposer.tsx`, `SearchSurface.tsx`, `VoiceInput.tsx`, `DictationField.tsx`, `ChatAnswer.tsx`, `ChatHistoryList.tsx`, `MemberAccess.tsx`. Search/assistant source handling is shared across home and chat. Tiptap editor is lazy-loaded. Shared domain TS is transpiled by `build-server.mjs`; edit TS source, not emitted modules.

## 4. Features and implementation locations

| Feature | Frontend | Server/domain |
|---|---|---|
| Dashboard/search/calendar | `WorkbenchHome`, `HomeSearch`, `CabinetCalendar` | `workspace-search`, `home-search`, `cloud-app`, `context-chat` |
| Client dossiers/instructions/sources | `ClientDossier`, `ClientInstructionList`, interview/import components | `handover-routes`, `instruction-ai`, `handover-service`, documentary modules |
| Passations/assigned work | `CampaignWorkspace.tsx`; see `App.tsx` imports for the active screens | `workflow-model`, `handover-routes`, versioned records |
| VAT portfolio/reprise/import | `VatDesk`, `VatPortfolioImport`, `vat-portfolio.ts` | `handover-routes`, generated VAT domain |
| Knowledge/review | `Knowledge`, `WorkspaceLibrary`, card editor/review dialogs | card versions, published/reviewed status, evidence invalidation |
| Assistant/history/plans | `DossierAssistant`, `ChatAnswer`, `AgentPlanCard` | `ai-routes`, `context-chat`, `agent-planner`, `grounded-ai` |
| Matrix | `MatrixWorkspace.tsx`, `matrix.css`, `shared/matrix-values.mjs` | `server/matrix.mjs`; documentary/AI cells, source-version quotes, author/reviewer attribution |
| Team/settings/connectors | `WorkspaceSettings`, `CloudSettings`, `DossierConnections`, `SettingsSections` | `cloud-app`, `connections`, `connection-auth`, `connection-scope`, `additional-connectors` |
| Tours/first use | `GuidedTour.tsx`, `tour-model.ts`, `SectionGuide.tsx` | Browser-local versioned seen state; scoped by cabinet/user/role/view |

Matrix supports client/document rows, custom typed columns, presets, density modes, source inspection, cell review, persistence and CSV export. Sharing is optional, restricted to members authorized for **all** included dossiers; writable roles edit, author attribution is retained, owner controls sharing. Do not claim realtime shared cursors. Cabinet identity icons/custom uploads are device-local; navigation icons are monochrome without backing tiles.

## 5. Backend, database and permissions

`createCloudApp()` in `server/cloud-app.mjs` composes authentication, transactional tenant work and feature modules. `server/supabase-edge.mjs` restricts methods/headers/origin/region and adapts to Edge Node HTTP. `cloud-store.mjs` uses parameterized PostgreSQL queries, checked TLS, transactions/advisory locks and optimistic record versions. `app.mjs`/SQLite are a separate legacy implementation, not the cloud permission authority.

Schema `tacivora_private` is outside Supabase Data API; RLS enabled, privileges revoked for public/anon/authenticated. The API uses a privileged server connection: **application authorization remains mandatory**, RLS alone is insufficient.

| Table | Keys and relationships |
|---|---|
| `tenants` | Cabinet `id`, name/description, onboarding step, created |
| `members` | Clerk identity `id`; tenant FK; unique tenant/email; role/access JSON, active, version |
| `records` | `id`, tenant FK, kind, optional client identifier, JSON payload, version/timestamps; scope index tenant/kind/client |
| `invitations` | Tenant FK, email, permitted role/access, unique token hash, expiry, used/revoked/creator/delivery fields |
| `rate_limits` | Key/count/expiry |

Most business entities are typed `records`, **not separate SQL tables**: clients, sources, cards, interviews, tasks, open points, handover plans, audit/configuration and related entities. `client` and payload source IDs link these logically; not every JSON relationship is a SQL FK. See `types.ts`, `cloud-store.mjs` and feature modules for exact kind/payload schemas. Source/card versions govern evidence freshness and invalidation. Run migrations only against an explicitly selected test target.

Roles: `admin` manages cabinet, memberships/access/settings; `manager` manages/reviews work within scope; `contributor` creates/contributes within authorized dossiers; `reader` consults authorized content/personal work with narrower actions. Exact route policy varies: inspect `requireRole`, `checkAccess`, `tenantWork` and matrix sharing checks. Never trust client-side disabled controls. Invitations require verified matching email, expire, are revocable and single-use. Exports/deletion are privileged; cabinet deletion additionally requires confirmation and recent authentication.

Route inventory in §16 is extracted from current source, including local and cloud handlers; a listed route is not proof every hosting mode exposes it. Core groups: session/state/onboarding, members/invitations, clients/sources/interviews/cards, plans/tasks/points/VAT, matrix, chat/AI/usage, connector OAuth/import, settings/feature agreements, billing webhooks, cabinet export/delete and internal monitor/backup. Follow registration functions in `cloud-app.mjs` for middleware ordering.

## 6. AI and external integrations

- `shared/workers-ai-models.mjs`: current Worker model is `@cf/google/gemma-4-26b-a4b-it`. `server/gemini-provider.mjs` retains its historical name and alternative Gemini/Vercel/Netlify branches; do not assume the name proves Gemini is the active production path.
- Current Supabase configuration can call `TACIVORA_WORKERS_AI_URL` using server-only `TACIVORA_GEMINI_RELAY_KEY`; the Worker receives the matching `TACIVORA_AI_RELAY_KEY`. Worker `/inference` checks auth, input limits/model/schema; dictation uses `@cf/openai/whisper-large-v3-turbo`.
- `grounded-ai`, `documentary`, `instruction-ai`, `context-chat`, `agent-planner`, `answer-style`, `ai-usage`: grounded drafts/answers, citations, clarification/contradiction handling, quotas, plans and usage. Recheck access after calls. Outputs need human review; never fabricate evidence. No blanket zero-retention/EU-only inference guarantee.
- Real dossier tools are gated by eligibility, classification and explicit administrator acceptance of versioned policy (`shared/real-features-policy.json`, `feature-access.mjs`, `data-agreement.mjs`). Older docs saying all real-data AI is always closed are superseded by dated 29-Nov policy: verify flags/agreement before changes.
- Clerk: identity/session, email/Google sign-in; public and secret keys must match instance.
- Microsoft SharePoint/OneDrive, Google Drive/Gmail, Outlook and Pennylane: per-dossier authorized imports, OAuth/API credentials and encrypted connection storage. `docs/CONNECTEURS_CONFIGURATION.md` describes provider registrations/limits. Consent and a first real provider import are not automatically verified because UI exists. Pennylane partner OAuth approval is external; company API fallback is scoped/checked. Microsoft secret renewal is documented for 28-May-2027.
- Browser/local PDF/DOCX import differs from Edge automatic downloads: Supabase server excludes unavailable parsers; automatic Microsoft download is TXT/Markdown and Pennylane imports textual invoice snapshots.
- BOFiP/public references, Netlify Blobs/offsite backup, legacy Vercel Blob/Connect/AI Gateway, Stripe and monitoring adapters exist. Do not activate payments, paid plans, connectors or schedulers just to test. Backup/restore scripts are operationally sensitive.

## 7. Design and production/source differences — critical

French UI, concrete labels, no empty startup slogans, no decorative arrows or excess separator lines. Public font Inter (`Tacivora Public`); logo retains its brand font. Software uses existing Mona Sans/Inter stack. White/gray paper, graphite text, glacier/lavender stage backgrounds, consistent rounded cards. Software dark theme is nearly black (`#08090a` background, `#101113` surfaces), brand blue `#2f6bff`. Preserve semantic notifications/status colors and accessible contrast. CSS cascade is layered: `workspace-minimal.css` can override `workspace-appearance.css`; inspect computed styles before adding overrides. Preserve bottom-aligned sidebar scope/help/settings/profile.

Latest public baseline **on original machine only**: `artifacts/product-suite-release/site`, deployed as `https://008cd0d6.tacivora.pages.dev`, public `www.tacivora.com`. Previous layers are `discovery-release` then `cohesion-release`. Latest landing uses `landing-tour.js` → `landing-value.js` → `landing-matrix.js` with version `product-suite-1`; CSS order includes original landing assets, `landing-corrections.css`, `brand-harmony.css`, `landing-cohesion.css`, `product-suite.css`.

Current public product group: one connector card above shared-dossier and matrix cards (12px gaps), explicit titles/use descriptions, no time calculator. Four animated photo/product scenes, images/video, opposite-direction connector marquees and matrix loading sequence remain. Extra dark padding under scenes removed. No added trust-card badges; never invent RGPD/ISO/SOC certifications. Landing matrix chat mockup removed; actual software chat is retained. Footer guide beside QR, no fake composer and no arrow. New marketing screenshots were deferred by user; QA screenshots are not replacement marketing assets.

**Important limitation of this source-only ZIP:** recent marketing releases patch a preserved pre-rendered baseline and overlay workspace bundles; current React marketing source is not fully reconciled with production. Generated HTML/client bundles and `artifacts/` are excluded as requested. Therefore this archive does **not** contain the exact production release baseline. Public enhancement source and original public media ARE included. A full `npm run build:cloudflare` can regress marketing. Preparation scripts referencing omitted artifact/sibling paths will not work directly after unzip. Before publishing marketing, recover the known public baseline from the owner's original machine/hosting deployment or reconcile React marketing source; do not substitute an old artifact silently. See dated `docs/VERIFICATION_*2026-11-30.md` notes. The small client login fix and all current software source are included.

## 8. Local development — PowerShell from project root

```powershell
node --version                      # use Node 24.x
npm ci                              # includes pinned lockfile; network required
npm run dev                         # fictional local SQLite API :3017 + Vite :5173
```

`npm run dev` runs predev to regenerate server modules. `/demo` still uses browser-local demo; the legacy API is for local fictional flows. Do not put real customer files in local fixtures. To work on the workspace entry directly, open `http://127.0.0.1:5173/workspace.html`; hosted-demo routing in `api.ts` depends on `/demo`. `tests/matrix.browser.mjs` demonstrates a Vite rewrite for `/demo/`.

Shared cabinet mode (separate terminals, owner supplies `.env.local` privately, use a test database):
```powershell
npm run build:server
node --env-file=.env.local scripts/cloud-dev.mjs
# another terminal
npm run dev:ui
```

Vite proxies `/api` to :3017; production Edge variable changes that transport. Configure matching Clerk public/secret keys and authorized local redirects. `.env.example` is a historical name/template reference, not a complete current production recipe. Never paste secrets into chat. Only if explicitly authorized against a verified test database:
```powershell
node --env-file=.env.local scripts/cloud-migrate.mjs
```

## 9. Build, type-check and tests

```powershell
npx tsc --noEmit
npm test                            # pretest builds shared server ESM
node --test tests/hosted-api.test.mjs tests/matrix-values.test.mjs
npm run build                       # generic frontend + SEO; marketing caveat above
npm run check:seo
node scripts/check-client-secrets.mjs
$env:TACIVORA_BUILD_DIR='artifacts/workspace-build'
node scripts/build-workspace.mjs     # requires matching production Clerk publishable key
npm run build:supabase
```

No dedicated lint script/config is declared; do not invent `npm run lint`. Type-check plus targeted tests are the normal checks. DB tests may skip without `POSTGRES_URL`; broad tests with environment configuration can call services/mutate test tenants. Do not run production writes or paid AI to validate UI.

Browser tests use Playwright. Existing scripts often hard-code a Windows Chromium path under `capture/test-browser/...`, intentionally omitted from ZIP. Install a browser and update only the test harness executable selection (e.g. use `chromium.launch({headless:true})`) before running:
```powershell
npx playwright install chromium
node tests/matrix.browser.mjs
# Only read-only public checks; no private sign-in or AI calls:
$env:TACIVORA_TEST_ROOT='https://www.tacivora.com'
node tests/product-suite.browser.mjs
```
Local product-suite tests require the omitted prepared release directory. Current UI was previously checked at 1440/390px, connector scenes/sources, four animated chapters, matrix, no overflow/page errors; software tours/themes and login forms had separate checks. Handover creation itself did not rerun the application suite.

## 10. Deployment reference — DO NOT run for this handover

Use the existing accounts/projects; no new services. Frontend project is `tacivora`, production branch `main`. Worker name/config is `cloudflare/wrangler.toml`. Credentials remain provider-managed. Commands below are reference, not authorization.

Generic full Pages build (only after marketing-source reconciliation):
```powershell
$env:VITE_TACIVORA_EDGE_URL='https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api'
npm run build:cloudflare
npx wrangler pages deploy dist --project-name tacivora --branch handover-preview
# Promote/deploy main only after explicit publication authorization and verification.
```

Preserve current marketing while updating workspace (requires recovered baseline):
```powershell
$env:TACIVORA_BUILD_DIR='artifacts/workspace-build'
node scripts/build-workspace.mjs
$env:TACIVORA_WORKSPACE_BASELINE='artifacts/product-suite-release/site'
$env:TACIVORA_WORKSPACE_BUILD='artifacts/workspace-build'
$env:TACIVORA_WORKSPACE_RELEASE='artifacts/next-release/site'
node scripts/prepare-workspace-release.mjs
npx wrangler pages deploy artifacts/next-release/site --project-name tacivora --branch handover-preview
$env:TACIVORA_TEST_ROOT='https://YOUR-PREVIEW.pages.dev'
$env:TACIVORA_QA_DIR='artifacts/next-qa'
node scripts/verify-workspace-release.mjs
```

The original machine deployed from sibling `work/tacivora-footer-only-20261127` because it held existing Pages tooling context; it is excluded. Use an authenticated Wrangler environment instead of assuming that sibling exists. `NODE_USE_SYSTEM_CA=1` was required on that Windows host for Node HTTPS; never disable TLS verification.

Worker and backend are separate releases:
```powershell
npx wrangler deploy --config cloudflare/wrangler.toml
# Set required Worker secret through Wrangler's secure prompt, never inline:
npx wrangler secret put TACIVORA_AI_RELAY_KEY --config cloudflare/wrangler.toml
npm run build:supabase
npx supabase functions deploy tacivora-api --project-ref otsaxjkftuqkphcbjnlu --workdir artifacts/supabase-edge
```
Supabase build generates `verify_jwt=false` because Clerk tokens and Stripe signatures are verified by the app. Never remove those checks. API origin is canonical `www`; region parameter is constructed in `hosted-api.ts` (do not copy historical spellings from docs). Preserve `_headers`, `_redirects`, all nine workspace/account route shells. Run production hash/browser checks after authorized releases. No deployment was performed for this export.

## 11. Environment configuration

Core local: `HOST`, `PORT`, `DEMO_MODE`. Shared API: `POSTGRES_URL`, `CLERK_SECRET_KEY`, `APP_ORIGIN`; browser: `VITE_CLERK_PUBLISHABLE_KEY` (fallback `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`), `VITE_TACIVORA_EDGE_URL`. Supabase: `TACIVORA_HOSTING_PROVIDER`, region/provider runtime vars, optional CA injection. Only public configuration may enter Vite.

AI: explicit feature flags, model/provider configuration and quota/relay vars; current relay pairing explained in §6. Connectors: `TACIVORA_CONNECTION_KEY`, provider client IDs/secrets, optional server-only `TACIVORA_CONNECTIONS` and credential variables referenced by configuration. Backup/monitor/billing use separate credentials. Do not copy historical `.env.example` origins blindly. Exact statically referenced names and source locations are in §15; this is a code inventory, **not** a list of variables all required simultaneously. Dynamic `credentialEnv` names are configured separately and cannot be enumerated statically.

## 12. Known debt, unfinished work and constraints

- Marketing source/release divergence and many one-off preparation scripts depend on excluded artifacts. Resolve this before normalizing the release pipeline; no refactor authorized during handover.
- Very dirty Git tree; many valuable features are uncommitted/untracked. ZIP includes relevant working source, not just HEAD. `.git` and ignored provider/runtime data are excluded.
- README and older operation/privacy/AI docs contain superseded hosting/model/Clerk/real-data statements. Prefer active code and dated verification/policy notes; do not present old claims as currently verified.
- CSS override layering is substantial; compact screenshots can mask contrast/spacing problems. Check actual computed light/dark and mobile/desktop views.
- External OAuth registrations/consent, first imports, commercial/legal readiness, billing activation, retention/backup/restore/monitor entitlement must be verified individually. No broad new audit was performed here.
- Local/device-only preferences (theme, first-use, uploaded cabinet icon) are not server-synced features. Source-driven auth URL fix must survive builds.
- Imports are constrained by host/parser limits. Model output is untrusted. Respect dossier access, evidence versioning, prompt-injection boundaries, quotas and explicit feature agreements.
- No real customer fixtures, credentials, dumps or operation capsules are shipped. Restore from separate authorized backups only; never seed a shared cabinet from demo data.
- Keep existing UI intentions: no decorative arrows, no fake certifications, no automatic payments/paid plans or unsolicited redesign. Do not rewrite marketing screenshots unless requested.

## 13. Git snapshot and archive contents

Branch: `main`. HEAD: `08353f6 Refine Tacivora workspace density and keyboard navigation`. Working-tree snapshot: **430 path/status entries**. See GIT_STATUS.txt.

`GIT_STATUS.txt` in the ZIP records the complete path/status snapshot (no diffs, environment values or Git history). It includes paths intentionally not exported, e.g. generated/private local files. Changes after that snapshot are limited to this handover and export utility/report. Dependency versions and generated inventory below reflect current disk files.

Archive includes allowed current sources/configuration, private-schema SQL, tests, documentation, dependency lockfile, public assets and this handover. Excludes `.git`, all secret env files (only checked `.env.example` permitted), provider state, `.agents/.codex`, local data/dumps/backups, prospect lists/commercial CRM, captures, research, build output and generated server modules. `ARCHIVE_MANIFEST.json` gives per-file SHA-256. `SECRET_SCAN_REPORT.json` records actual ZIP-content checks, not a provider/account audit. Detection checks known local environment secret values and common token/private-key/credential patterns; automated scanning cannot prove absence of unknown secrets or steganographic data.

## 14. Runtime dependency versions

| Package | Declared version |
|---|---|
| @clerk/backend | 3.26.3 |
| @clerk/localizations | 4.24.2 |
| @clerk/react | 6.18.2 |
| @dnd-kit/core | 6.3.1 |
| @netlify/blobs | ^11.1.9 |
| @tiptap/pm | 3.35.0 |
| @tiptap/react | 3.35.0 |
| @tiptap/starter-kit | 3.35.0 |
| @vercel/blob | 2.3.0 |
| @vercel/connect | 2.5.6 |
| ai | 7.0.155 |
| express | 5.1.0 |
| gsap | 3.15.1 |
| lucide-react | 0.468.0 |
| mammoth | 1.11.0 |
| pdf-lib | ^1.17.1 |
| pdf-parse | 2.4.5 |
| pdfjs-dist | 5.4.296 |
| pdfkit | 0.17.2 |
| pg | 8.23.1 |
| postal-mime | 4.0.8 |
| react | 19.2.9 |
| react-dom | 19.2.9 |
| read-excel-file | 9.3.20 |
| serverless-http | ^4.0.0 |
| stripe | 23.1.0 |
| xlsx | https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz |

Development dependencies: `@stripe/cli` ^1.55.8, `@types/node` 24.19.2, `@types/react` 19.2.2, `@types/react-dom` 19.2.2, `@vitejs/plugin-react` 5.1.1, `esbuild` 0.28.2, `playwright` 1.64.1, `typescript` 5.9.3, `vite` 7.3.7. Exact transitive versions: `package-lock.json`.

## 15. Environment-name inventory (values deliberately omitted)

- `AI` — `cloudflare/ai-relay.mjs`
- `APP_ORIGIN` — `server/billing.mjs`, `server/cloud-app.mjs`
- `BLOB_READ_WRITE_TOKEN` — `server/backup-storage.mjs`
- `CHROMIUM_EXECUTABLE_PATH` — `scripts/render-marketing-social.mjs`, `tests/marketing.browser.mjs`
- `CLERK_SECRET_KEY` — `server/cloud-app.mjs`, `server/pilot-readiness.mjs`
- `CRON_SECRET` — `server/offsite-backup.mjs`, `tests/grounded-ai.test.mjs`
- `DATABASE_PATH` — `server/store.mjs`
- `DEMO_MODE` — `server/index.mjs`
- `GEMINI_API_KEY` — `server/gemini-provider.mjs`
- `GMAIL_TEST` — `tests/connections.test.mjs`
- `GOOGLE_GEMINI_BASE_URL` — `server/gemini-provider.mjs`
- `HOST` — `server/index.mjs`
- `NETLIFY` — `server/backup-storage.mjs`, `server/gemini-provider.mjs`
- `NETLIFY_BLOBS_CONTEXT` — `server/backup-storage.mjs`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — `server/cloud-app.mjs`, `server/pilot-readiness.mjs`
- `NODE_ENV` — `server/app.mjs`, `server/cloud-app.mjs`
- `PORT` — `server/index.mjs`
- `POSTGRES_URL` — `server/cloud-store.mjs`, `server/offsite-backup.mjs`
- `SB_REGION` — `server/supabase-edge.mjs`
- `STRIPE_ENFORCE_LIMITS` — `server/plan-limits.mjs`
- `STRIPE_LIVE_READY` — `server/billing.mjs`
- `STRIPE_MODE` — `server/billing.mjs`, `server/pilot-readiness.mjs`
- `STRIPE_PORTAL_CONFIGURATION` — `server/billing.mjs`
- `STRIPE_PRICE_EQUIPE` — `server/billing.mjs`
- `STRIPE_PRICE_ESSENTIEL` — `server/billing.mjs`
- `STRIPE_SECRET_KEY` — `server/billing.mjs`
- `STRIPE_TAX_MODE` — `server/billing.mjs`
- `STRIPE_TAX_REGISTRATION_VERIFIED` — `server/billing.mjs`
- `STRIPE_WEBHOOK_SECRET` — `server/billing.mjs`, `tests/billing.test.mjs`
- `TACIVORA_AI_ENABLED` — `server/ai-routes.mjs`, `tests/ai-cloud.test.mjs`
- `TACIVORA_AI_RELAY_KEY` — `cloudflare/ai-relay.mjs`
- `TACIVORA_BACKUP_KEY` — `server/backup-storage.mjs`, `server/offsite-backup.mjs`
- `TACIVORA_BACKUP_PROVIDER` — `server/backup-storage.mjs`
- `TACIVORA_BROWSER` — `tests/marketing.browser.mjs`
- `TACIVORA_BROWSER_PATH` — `tests/agent-workflow.browser.mjs`
- `TACIVORA_BUILD_DIR` — `scripts/build-cloudflare.mjs`, `scripts/build-seo.mjs`
- `TACIVORA_CAPTURE` — `tests/marketing.browser.mjs`
- `TACIVORA_CONNECTIONS` — `server/connections.mjs`, `tests/connection-routes.test.mjs`
- `TACIVORA_CONNECTION_KEY` — `server/connection-auth.mjs`, `tests/connection-routes.test.mjs`
- `TACIVORA_DOCUMENTARY_LAUNCH` — `server/cloud-app.mjs`, `server/pilot-readiness.mjs`
- `TACIVORA_EDGE_QA_URL` — `scripts/verify-seo-live.mjs`
- `TACIVORA_GEMINI_RELAY_KEY` — `server/gemini-provider.mjs`, `netlify/functions/gemini-relay.mjs`
- `TACIVORA_GEMINI_RELAY_URL` — `server/gemini-provider.mjs`
- `TACIVORA_GOOGLE_CLIENT_ID` — `tests/connection-routes.test.mjs`
- `TACIVORA_GOOGLE_CLIENT_SECRET` — `tests/connection-routes.test.mjs`
- `TACIVORA_HOSTING_PROVIDER` — `server/backup-storage.mjs`, `server/cloud-store.mjs`
- `TACIVORA_M365_FOLDERS` — `server/microsoft-connector.mjs`
- `TACIVORA_MICROSOFT_CLIENT_ID` — `tests/connection-routes.test.mjs`
- `TACIVORA_MICROSOFT_CLIENT_SECRET` — `tests/connection-routes.test.mjs`
- `TACIVORA_MONITOR_SECRET` — `server/pilot-readiness.mjs`, `monitoring/check-monitor.mjs`
- `TACIVORA_NETLIFY_BLOB_TOKEN` — `server/backup-storage.mjs`
- `TACIVORA_NETLIFY_SITE_ID` — `server/backup-storage.mjs`
- `TACIVORA_ORIGIN` — `monitoring/check-monitor.mjs`
- `TACIVORA_PERFORMANCE` — `tests/marketing.browser.mjs`
- `TACIVORA_POSTGRES_CA` — `server/cloud-store.mjs`, `scripts/build-supabase.mjs`
- `TACIVORA_QA_DIR` — `scripts/verify-ai-usage-live.mjs`, `scripts/verify-workspace-release.mjs`
- `TACIVORA_REAL_PILOT_CABINET` — `server/cloud-app.mjs`, `server/pilot-readiness.mjs`
- `TACIVORA_RECOVERY_KEY_SOURCE` — `scripts/recovery-drill.mjs`
- `TACIVORA_RECOVERY_PASSPHRASE` — `scripts/portable-recovery.mjs`
- `TACIVORA_RELEASE_DIR` — `tests/cohesion.browser.mjs`, `tests/product-suite.browser.mjs`
- `TACIVORA_RENDER_BROWSER` — `motion/render-flow-loops.mjs`, `motion/render-handover.mjs`
- `TACIVORA_SMOKE` — `tests/marketing.browser.mjs`
- `TACIVORA_SUITE_CHECK` — `tests/cohesion.browser.mjs`, `tests/product-suite.browser.mjs`
- `TACIVORA_TEST_ORIGIN` — `tests/marketing.browser.mjs`
- `TACIVORA_TEST_PERSONA` — `tests/agent-workflow.browser.mjs`
- `TACIVORA_TEST_ROOT` — `scripts/smoke-agent-live.mjs`, `scripts/verify-ai-usage-live.mjs`
- `TACIVORA_WORKERS_AI_URL` — `server/gemini-provider.mjs`
- `TACIVORA_WORKSPACE_BASELINE` — `scripts/prepare-workspace-release.mjs`
- `TACIVORA_WORKSPACE_BUILD` — `scripts/prepare-workspace-release.mjs`
- `TACIVORA_WORKSPACE_RELEASE` — `scripts/prepare-workspace-release.mjs`, `scripts/verify-workspace-release.mjs`
- `TEST_CONNECTOR_KEY` — `tests/connection-routes.test.mjs`
- `VERCEL` — `server/pilot-readiness.mjs`
- `VITE_CLERK_PUBLISHABLE_KEY` — `src/AccountApp.tsx`, `scripts/build-workspace.mjs`
- `VITE_TACIVORA_EDGE_URL` — `src/AiControls.tsx`, `src/AiProvenance.tsx`
- `VITE_TACIVORA_INSTRUCTION_API` — `src/QuickNote.tsx`

## 16. Literal API route inventory (local and cloud)

| Method | Path | Implementation |
|---|---|---|
| DELETE | `/api/cabinet` | `server/cloud-app.mjs` |
| DELETE | `/api/sources/:id` | `server/app.mjs` |
| DELETE | `/api/sources/:id` | `server/cloud-app.mjs` |
| GET | `/api/ai/usage` | `server/cloud-app.mjs` |
| GET | `/api/billing` | `server/billing.mjs` |
| GET | `/api/cabinet/export` | `server/cloud-app.mjs` |
| GET | `/api/cabinet/retention` | `server/cloud-app.mjs` |
| GET | `/api/clients/:id/ai-access` | `server/ai-routes.mjs` |
| GET | `/api/clients/:id/connections` | `server/connections.mjs` |
| GET | `/api/clients/:id/export` | `server/app.mjs` |
| GET | `/api/clients/:id/export` | `server/cloud-app.mjs` |
| GET | `/api/data-agreement/receipt` | `server/data-agreement.mjs` |
| GET | `/api/data-agreement` | `server/data-agreement.mjs` |
| GET | `/api/health` | `server/cloud-app.mjs` |
| GET | `/api/internal/backup` | `server/cloud-app.mjs` |
| GET | `/api/internal/monitor` | `server/cloud-app.mjs` |
| GET | `/api/matrices` | `server/matrix.mjs` |
| GET | `/api/pilot/review` | `server/pilot-review.mjs` |
| GET | `/api/pilot/status` | `server/cloud-app.mjs` |
| GET | `/api/public/ai-usage` | `server/cloud-app.mjs` |
| GET | `/api/public/assistant` | `server/public-ai.mjs` |
| GET | `/api/session` | `server/app.mjs` |
| GET | `/api/session` | `server/cloud-app.mjs` |
| GET | `/api/sources/:id` | `server/app.mjs` |
| GET | `/api/sources/:id` | `server/cloud-app.mjs` |
| GET | `/api/state` | `server/app.mjs` |
| GET | `/api/state` | `server/cloud-app.mjs` |
| GET | `/{*path}` | `server/app.mjs` |
| PATCH | `/api/ai/settings` | `server/ai-routes.mjs` |
| PATCH | `/api/campaigns/:id` | `server/app.mjs` |
| PATCH | `/api/campaigns/:id` | `server/cloud-app.mjs` |
| PATCH | `/api/cards/:id` | `server/app.mjs` |
| PATCH | `/api/cards/:id` | `server/cloud-app.mjs` |
| PATCH | `/api/members/:id` | `server/app.mjs` |
| PATCH | `/api/members/:id` | `server/cloud-app.mjs` |
| PATCH | `/api/onboarding` | `server/cloud-app.mjs` |
| PATCH | `/api/points/:id` | `server/app.mjs` |
| PATCH | `/api/points/:id` | `server/cloud-app.mjs` |
| PATCH | `/api/settings/cabinet` | `server/app.mjs` |
| PATCH | `/api/settings/cabinet` | `server/cloud-app.mjs` |
| PATCH | `/api/settings/profile` | `server/app.mjs` |
| PATCH | `/api/settings/profile` | `server/cloud-app.mjs` |
| PATCH | `/api/settings/real-features` | `server/feature-access.mjs` |
| PATCH | `/api/tasks/:id` | `server/app.mjs` |
| PATCH | `/api/tasks/:id` | `server/cloud-app.mjs` |
| POST | `/api/ai/trial` | `server/ai-routes.mjs` |
| POST | `/api/billing/checkout` | `server/billing.mjs` |
| POST | `/api/billing/portal` | `server/billing.mjs` |
| POST | `/api/billing/refresh` | `server/billing.mjs` |
| POST | `/api/billing/webhook` | `server/billing.mjs` |
| POST | `/api/cabinet/retention` | `server/cloud-app.mjs` |
| POST | `/api/campaigns` | `server/app.mjs` |
| POST | `/api/campaigns` | `server/cloud-app.mjs` |
| POST | `/api/chat/context` | `server/ai-routes.mjs` |
| POST | `/api/clients/:id/` | `server/ai-routes.mjs` |
| POST | `/api/clients/:id/connections/:provider/authorize` | `server/connections.mjs` |
| POST | `/api/clients/:id/connections/:provider/browse` | `server/connections.mjs` |
| POST | `/api/clients/:id/connections/:provider/disconnect` | `server/connections.mjs` |
| POST | `/api/clients/:id/connections/:provider/scope` | `server/connections.mjs` |
| POST | `/api/clients/:id/connections/:provider/sync` | `server/connections.mjs` |
| POST | `/api/clients/:id/connections/pennylane/key` | `server/connections.mjs` |
| POST | `/api/clients/:id/connector/sync` | `server/handover-routes.mjs` |
| POST | `/api/clients/:id/generate` | `server/app.mjs` |
| POST | `/api/clients/:id/generate` | `server/cloud-app.mjs` |
| POST | `/api/clients/:id/instruction-suggestion` | `server/ai-routes.mjs` |
| POST | `/api/clients/:id/points` | `server/app.mjs` |
| POST | `/api/clients/:id/points` | `server/cloud-app.mjs` |
| POST | `/api/clients/:id/questions` | `server/app.mjs` |
| POST | `/api/clients/:id/questions` | `server/cloud-app.mjs` |
| POST | `/api/clients/:id/sources` | `server/app.mjs` |
| POST | `/api/clients/:id/sources` | `server/cloud-app.mjs` |
| POST | `/api/clients/:id/tasks` | `server/app.mjs` |
| POST | `/api/clients/:id/tasks` | `server/cloud-app.mjs` |
| POST | `/api/clients` | `server/app.mjs` |
| POST | `/api/clients` | `server/cloud-app.mjs` |
| POST | `/api/connections/complete` | `server/connections.mjs` |
| POST | `/api/data-agreement/accept` | `server/data-agreement.mjs` |
| POST | `/api/demo` | `server/app.mjs` |
| POST | `/api/invitations/:id/revoke` | `server/cloud-app.mjs` |
| POST | `/api/invitations/accept` | `server/cloud-app.mjs` |
| POST | `/api/invitations/check` | `server/cloud-app.mjs` |
| POST | `/api/invitations/preview` | `server/cloud-app.mjs` |
| POST | `/api/invitations` | `server/app.mjs` |
| POST | `/api/invitations` | `server/cloud-app.mjs` |
| POST | `/api/logout` | `server/app.mjs` |
| POST | `/api/logout` | `server/cloud-app.mjs` |
| POST | `/api/matrices` | `server/matrix.mjs` |
| POST | `/api/onboarding/cabinet` | `server/cloud-app.mjs` |
| POST | `/api/onboarding/first-passation` | `server/cloud-app.mjs` |
| POST | `/api/public/assistant` | `server/public-ai.mjs` |
| POST | `/api/public/demo-answer` | `server/public-ai.mjs` |
| POST | `/api/public/demo-context-chat` | `server/public-ai.mjs` |
| POST | `/api/public/demo-instruction` | `server/public-ai.mjs` |
| POST | `/api/public/demo-transcribe` | `server/public-ai.mjs` |
| POST | `/api/public/demo-vat-draft` | `server/public-ai.mjs` |
| PUT | `/api/pilot/review` | `server/pilot-review.mjs` |