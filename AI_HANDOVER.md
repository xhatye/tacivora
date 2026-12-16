## Quota consistency published — 6 December 2026 — current production

Published https://678a3f0e.tacivora.pages.dev / software a1e8c94bda, API62 read back identical. User screenshot was confirmed live: aggregate daily12/30 (60% remaining), chat bucket10/10 with a different rolling24h reset. Public usage windows now report the actual chat bucket and matching reset; totals stay separately available, scope parameter supports other tools. Restored bundle uses isolated updated AiUsageMeter (also refreshed after errors). All public AI reservations now check four constraints atomically before spending any; rejected attempts do not partly increment daily/weekly/monthly. No limits reset/increased.27 domain/API tests, TypeScript, live browser mobile/desktop light/dark, live429 before/after equality pass; client819/19 clean. Active pointer and retained URLs updated. Build only prepare-software-rollback.mjs. Details docs/QUOTA_CONSISTENCY_2026-12-06.md. Prior ontology real-model verification limitation still applies.

## Ontology published — 6 December 2026 — current production

Explicit user approval received. Published frontend https://84b9d9e8.tacivora.pages.dev / key f269ab8f49, API61 (read back identical). Restored dashboard/layout/neutral palette/model menu/motion/radii preserved. Eighteen domain/API tests and live browser UI flows (mocked inference) pass desktop/mobile light/dark, including plan/apply/reload. Auth401 and foreign-origin403 verified. Client scan802 files/19 variables clean. ACTIVE_SOFTWARE_RELEASE, retained assets and publication manifest updated.

IMPORTANT verification limit: real greeting passed after read-selection fix. Retirement generation still confused departing/replacement participants and was rejected before writes. Final schema now has distinct action shapes and explicit readerId/contributorId, tested locally; real retry hit demo daily quota429 (2026-12-07T08:11:07.848Z). Do NOT claim final real-model handover passed. No private cabinet command was submitted. Do not reset/bypass quotas. Temporary public fixture diagnostics removed. The separate preview is closed410. Details docs/ONTOLOGY_2026-12-06.md; live UI reports under artifacts/software-rollback-release/ontology-qa/live-checks.json. Build only prepare-software-rollback.mjs; do not rebuild rejected App layout.

## Ontology candidate — 6 December 2026 — NOT PUBLISHED

User authorized replacing keyword command routing with AI interpretation over accounting handover objects and expanding executable actions. Implemented shared/handover-ontology.mjs, ontology-model/routes, isolated OntologyPlan, demo adapter and restored-bundle-only chat patch. Source agentIntent/name matching functions removed; normal chat now always uses /ontology/chat in the candidate. Nine typed actions, semantic read selection, clarification, one model correction, stored/expiring plans, access/version fingerprint, transaction + audit + replay safety; preserve restored dashboard/layout/model menu/motion/radii. Details and limits: docs/ONTOLOGY_2026-12-06.md.

17 local domain/API tests + browser desktop/mobile light/dark clarification/plan/apply/reload pass, TypeScript pass, client scan clean. Actual model on isolated fixture preview: greeting passed once; retirement failed missing owner; later attempts returned503. Correction is tested locally but NOT verified against live model. Production deploy was rejected by automatic approval review pending explicit approval. Preview update also rejected; preview was replaced with a410 tombstone to remove the application bundle. Production remains API56 / f87eefe3 / key6c9778a6e9. ACTIVE_SOFTWARE_RELEASE is intentionally unchanged. Local rollback release directory now contains an UNPUBLISHED CANDIDATE; do not treat its release.json as deployed. Do not retry publication without resolving approval. Backend source/bundle ready for later approved deployment; preserve v56 backup under artifacts/ontology-release/live-v56.

## Shared site radius — 6 December 2026 — current production

Published https://f87eefe3.tacivora.pages.dev. Software6c9778a6e9 unchanged, radius9998290cb9; API56 unchanged. User authorized the radius scale across ALL site pages including landing and software:8px controls/small cards,12px large panels/dialogs, circular avatars. src/site-radius.css is the only visual change. prepare-software-rollback.mjs now adds a versioned radius stylesheet and data-site-radius attribute to all27 HTML pages AFTER verifying the original baseline. Public files are no longer identical only because of this authorized style link and scope attribute; content/scripts/layout remain baseline. The phone illustration silhouette retains its device geometry.

Checks across Home/Pricing/Security/Demo1440/390 pass:8px controls,12px principal surfaces, circle avatars, no overflow/page errors. Extra scan found no old large UI radii on Pricing/Security/Demo; only illustrated phone frame on Home. Client scan786 files/19 variables clean. Evidence artifacts/software-rollback-release/radius-qa; checker scripts/check-site-radius.mjs. Build ONLY prepare-software-rollback.mjs; active pointer and retained radius asset updated. Current deployment supersedes earlier ids below.
## Shared software motion — 6 December 2026 — current

Published https://62d31877.tacivora.pages.dev, software6c9778a6e9, API56 unchanged. Pre-Dust restored layout remains approved. User additionally requested standardized transitions for ALL software clickables, excluding landing. src/software-motion.css is bundled by RollbackModelSelector; private HTML bodies get data-software-motion. No baseline public files changed. Productive timing110ms controls/70ms press/150ms menus/240ms panels; explicit hover/press/focus-related properties, Standard chevron, native popover entry+exit using display/overlay allow-discrete and starting-style. Keep usage mounted after first opening to avoid height collapse on close; menu position reads offset dimensions. Dialog/tab entrance and supported details expansion included; no new dependencies or delayed actions. Reduced-motion suppresses movement. React-unmounted dialogs still remove immediately; do not claim new exit orchestration there.

Tests local and live measure actual menu animations and cover75 home plus29/25 dossier controls, Escape/outside dismissal, popup height, tabs/search dialog/nav,1440/390 light/dark/reduced and landing exclusion. Original software regression, Clerk forms and tsc pass; client scan785 files/19 variables clean. Details docs/SOFTWARE_MOTION_2026-12-06.md. Build ONLY prepare-software-rollback.mjs; retained assets and active-release pointer updated. Older deployment ids below superseded.
## Model selector visual refinement — 6 December 2026 — current

Published https://91ab59f3.tacivora.pages.dev, software9e2c2f77e0; API56 unchanged. Pre-Dust rollback remains authoritative. ONLY RollbackModelSelector and its scoped CSS changed: borderless Standard trigger with two-bar tier icon, 400px popup, Standard label left/Gemma4 right/check mark, existing admin settings and usage preserved. No fake Basic/Premium or other provider options added. Original dashboard/nav/registration and neutral themes retained; public baseline files still identical. Browser tests local+live1440/390 light/dark check trigger border0/box-shadow none, row sizing, menu, original dashboard, sidebar and no overflow; tsc passes, client scan770 files/19 variables clean. Build with prepare-software-rollback.mjs only; active release pointer updated. Older rollback docs deployment ids superseded by this entry.
## USER ROLLBACK — 6 December 2026 — authoritative current release

User rejected the whole Dust/agent-first refactor and requested restoration BEFORE it, retaining ONLY neutral black/white backgrounds and the shown model selector. Published https://4c2f6143.tacivora.pages.dev, software8a5492a60d. Baseline is guided-onboarding-release/site8ec488ae/key075625c81d. Original dashboard/topbar/sidebar/chat/connector arrangement and registration/guide restored. API is exact old v54 source, redeployed as v56 and read back identical. No data deleted.

BUILD ONLY via node scripts/prepare-software-rollback.mjs; deploy artifacts/software-rollback-release/site. See artifacts/ACTIVE_SOFTWARE_RELEASE.json. DO NOT rebuild current App.tsx/DossierAssistant/SearchComposer/CabinetOnboarding sources or run agent release/navigation scripts: those contain rejected changes. Archived rejected-source snapshot and original compiled baseline are retained for recovery; this exported workspace lacks a matching historical Git checkout. Only3 focused patches to baseline app: neutral-theme class, isolated RollbackModelSelector component, reset home/sidebar preference once. Public baseline files identical. Retain all published immutable URLs; rollback builder preserves previous rollback assets too.

Checks: tsc passes, client scan755 files/19 variables clean; original home/model/sidebar1440/390 light/dark local+live pass; original five-step guide parent/mic checks pass1440/390; Clerk forms pass without submitting;6 restored backend tests pass. Brave was signed out; public demo shows restored dashboard/navigation/model menu. Details docs/SOFTWARE_ROLLBACK_2026-12-06.md. Historical agent/Dust entries below are superseded and must not be re-applied unless the user asks.
## AI-only chat and hidden-menu blank screen — 5 December 2026 — current

Published main https://0fadcae7.tacivora.pages.dev, software1daf558ed2, navigation602345f400, API v55. Supersedes the Dust-only release. Ordinary chat now always calls authenticated /chat/context with conversation:true and optional empty refs, plus last3 accessible AI exchanges. It no longer calls /questions or silently substitutes documentary output. Demo uses the scoped demo-context-chat counterpart. Empty cabinet greetings receive model-generated answers; provider errors retain the draft. Existing auth, quotas, AI activation, dossier scopes and post-generation version/revocation checks retained. No private context is sent to the public site assistant. Unpersisted attachments require dossier insertion for authorized context.

Desktop hidden sidebar is display:none; main explicitly stays grid-row1. Fixes the persisted blank screen after hide+refresh. Browser regression covers collapse/reopen/reload plus exact reported greeting, followup and 503 without fallback at1440/390. Full dust-home1440/768/390/320 light/dark and8 server cases pass; tsc and client scan740 files/19 variables clean. Actual Brave returned a real Gemma answer to Bonjour, à quoi sers-tu ? and menu hide/reopen kept chat visible. Automatic review rejected a second live followup because of possible cabinet-context transmission; did not retry, followup tested with mocks. No real dossier changes. Details docs/CHAT_AI_ONLY_FIX_2026-12-05.md; API v54 rollback under artifacts/chat-ai-fix/live-v54. Retain all published assets via published-versions.json; navigation CSS lives at root.
## Dust-inspired home and restored cabinet microphone — 5 December 2026 — current

Published main https://51db1411.tacivora.pages.dev, custom domain checked in the user's authenticated Brave tab. Software key97afa8786c, public entry602345f400 retained. One centered compact composer, personalized heading, vertical starters, inset neutral main canvas, sidebar new conversation/search/history. Home topbar and permanent pilot disclaimers removed. Small microphone restored even with whole-cabinet scope; existing VoiceInput/server preflight and on-demand first-use acknowledgement retained. Visible SharePoint/OneDrive/Pennylane cluster restored. Dossier/model popups have normal-width rows; confusing context-counter popup removed. Actual configured Gemma4 only, no fake tiers. User cancelled screenshot delivery; no screenshot needed in response.

QA: tsc passes, client scan704 files/19 variables clean; dust-home browser1440/768/390/320 light/dark passes, authenticated cabinet dictation enabled/disabled1440/390 passes, guided-onboarding parent regression passes and Clerk forms pass without submission. Real Brave shows micro/connectors, no banner/topbar and normal model/dossier menus. Unsent Bonjour Tacivora restored, never sent. Build workflow and all previously published assets retained; details docs/DUST_HOME_2026-12-05.md.
## Agent-first software and neutral themes — 5 December 2026 — current

Published main https://4afeca85.tacivora.pages.dev, custom domain verified. Software key bfdf646fc7; public entry key 602345f400. This is the user's explicit new authorization for reorganizing the software, superseding the earlier instruction to retain its old layout. Preserve the accepted public landing sequence and legal text.

App now opens the existing agent by default, with a v2 start-view preference migration. Former dashboard lives under Activité without duplicate chat. Five main nav destinations; TVA/matrix/import/review in expandable Outils. Flat #fafaf9/#fff and #191919/#222 themes, no grain/glyphs, Mona Sans. Three starters, recent dossiers, history on demand. Context menu reports selected docs, not fabricated token percentages; model/usage menus use real configuration/counters, with admin model changes in existing settings. Existing review-before-save actions, permissions, consent, API sessions and backend unchanged.

After account/cabinet: Essai/149/299 cards, then welcome with guided-first-dossier or explore option. Paid choices go to existing finalization only. Shared public header now Connexion/Essayer gratuitement to /inscription/Contact (large screens); demo remains accessible. No phone, paid activation, new provider or general ontology engine added.

Build with scripts/prepare-agent-home-release.mjs then scripts/prepare-agent-entry-navigation.mjs. Base is the accepted guided-onboarding-release/site (8ec488ae). Isolated App/guide compilation shares accepted React and API functions; lazy chunks split rich editor/import libraries. Published files are retained via agent-home-release/published-versions.json. Do not full-build unrelated public source (missing landing-relay.css and old rejected redesigns).

QA: tsc passes; client scan668 files/19 known variables clean. agent-home.browser tests1440/768/390/320 x light/dark, migration, spacing/heading, microphone, sources/context/model menus, history, nav and side chat. Mocked AI produces a real local-demo proposal; no tasks save before confirmation and exactly one saves afterwards. Guided-onboarding test with TACIVORA_AGENT_RELEASE=1 passes1440/390 incl actual compiled parent2→3, cards/welcome, audio, deny/retry and source verification. Actual Clerk sign-in/sign-up forms pass1440/390 before and after deployment without submitting. Production SHA256 matches8 entry/assets; four live demo/theme checks plus Home/Pricing/Security headers pass with no page errors/overflow. Evidence artifacts/agent-home-release/{qa,onboarding-qa,auth-qa,production-qa}; design/build notes docs/AGENT_HOME_2026-12-05.md.

## Onboarding 2-to-3 routing regression and compact microphone — 4 December 2026 — current

User reproduced an exit to App after step2 and rejected the permanent dictation panel. Root cause: first-passation returns tenant.onboardingStep4; the parent Workspace on /espace then chose App and unmounted the guide. Source Workspace now latches guideOpen when starting a new/unconfigured cabinet and retains it across refreshes until explicit full navigation on pause/finish. Compiled Mb gets the same keepGuide latch. /demarrer remains explicit guide entry. Do not rely on child-only tests for this transition.

Guide reuses DictationField and its existing compact question-mode audio controls. Only the small mic is shown at bottom right of the textarea. No permanent VoiceInput note panel or Dictée vocale/En français labels. Mic remains visible before AI activation; required processing information is shown on demand, compact, only after mic/AI click. Existing consent/backend guards preserved. Optional DictationField onRequestVoice/onActivityChange and TrialAiActivation compact props leave other consumers unchanged. Preference explicitly saved to the authorized memory note extensions/ad_hoc/notes/2026-12-04-voice-icon-minimal-tacivora.md.

Tests now execute the ACTUAL compiled Workspace parent (Mb) together with the actual guide, with mocked loadState/API. New and existing cabinet paths verify step2 server transition2→4 stays in guide step3 on normal /espace entry; pause still exits and explicit guide resume works. Also mic geometry10px from right/bottom, zero permanent panel, first-use activation, compact audio capture/transcription, denied mic fallback, AI review and all five stages at1440/390. Tests/guided-onboarding.browser.mjs. Published main https://8ec488ae.tacivora.pages.dev; key075625c81d. Final browser suite passes1440/390 including compact activation grid, and client secret scan605 files/19 known variables is clean. Production guide JS/CSS, account and workspace runtime match SHA256; /espace references the new runtime and CSS. Evidence qa/production-compact-final.json.

## Five-stage guided onboarding with contextual AI and dictation — 4 December 2026 — current

Published main https://38e87f97.tacivora.pages.dev, superseding af45f3ba (same feature, finalized step focus). Key f8f00cdab1. Final static scan575 files/19 known variables clean;518 baseline files identical,27 HTML reference updates,30 added versioned resources including the prior published module URLs retained. Production checks verify SHA256 equality for guide JS/CSS, account and runtime; actual Clerk login/signup at1440/390 and public header/menu/footer/landing remain functional. qa/production.json.

User approved the five practical milestones and requested dictation for long text, contextual AI assistance, explicit wording and minimal design. Implemented CabinetOnboarding: cabinet, trial dossier, instruction/origin, optional team invite, personal retrieval test. Actual sources/cards saved via existing APIs. No real-data bypass, automatic publication or claim of colleague validation. AI uses existing /chat/context revision over one versioned working-source snapshot, only applies after user approval. Existing personal trial/processing and audio consent gates preserved. VoiceInput adds optional startOnOpen/activity callback, used only in guide; other callers unchanged.

Pause saves source draft and scoped metadata; resume reminder is added beside the existing App without rebuilding the software. Old general tour stays manually available and is not forced again after guide pause/finish on that device. Backend v54 read back and confirmed existing routes; unchanged. No account/invitation/model call performed on real data during QA.

Release artifacts/guided-onboarding-release/site, prepared with scripts/prepare-guided-onboarding-release.mjs from accepted cabinet-entry baseline060deb31. Actual template input remains ending-cta plus the precisely reapplied accepted auth/header/footer changes. Current new cache key f8f00cdab1. Retain all published module URLs listed in published-versions.json when preparing future builds. Source full Vite still has unrelated missing landing-relay.css; do not rebuild all source or roll back public landing.

QA: tests/guided-onboarding.browser.mjs tests real compiled component with production React/API wiring, microphone simulation, denied permission fallback, contextual AI mocks and review, pause/resume, retries, team invite mocks and personal source retrieval at1440/390. Six context/instruction server tests pass. tsc passes. Detailed report docs/GUIDED_ONBOARDING_2026-12-04.md.

## Accounting-firm entry flow and smaller RGPD — 4 December 2026 — current

Published main https://060deb31.tacivora.pages.dev, custom domain validated1440/390: actual Clerk login/signup forms and blue primary buttons/context/invitation text, menu/Escape, footer44px, landing sequence retained, no JS errors. qa/production.json. Public preview dee1dedc cannot mount Clerk forms on its origin; tested new static release with authorized production origin before publication (qa/domain-auth.json), then verified normally on custom domain after publication. No live account created or form submitted. Key fe9183fb22.

User requested accounting-firm onboarding instead of broad sector choices, current branding for signup/login/onboarding and public drawer, and a much smaller footer mark. Source CabinetOnboarding removes ActivityPicker only here; client sector catalog elsewhere remains valid for client businesses. Two steps: cabinet/name, then objective + trial dossier/date; objective persists in existing campaign name field, capped140 chars. Existing API/auth/private defaults unchanged. No invitation sent or account created during QA. AuthScreen adds firm context and invite explanation; preserves Clerk verification/recovery/redirects.

Prepared artifacts/cabinet-entry-release/site from ending-cta-release/site (4e34c9c3), not from dirty full-source Vite build. scripts/prepare-cabinet-entry-release.mjs compiles isolated Onboarding/AuthScreen, reuses accepted workspace React and exported API, versions13 affected modules plus2 CSS resources, keeps old URLs. Current key fe9183fb22.501 files identical,29 changed,15 added. Footer target44px/ring32/stars7/label9; Security remains112px. Menu uses gray paper, Mona Sans, cobalt CTA.

Local tests/cabinet-entry.browser.mjs passes1440/390, including real shipped module rendering with its production React runtime and CSS, isolated API creation/error/skip paths, menu/Escape, no errors and footer44. Source harness tests local data only. tsc/secret scan545 files/19 known values pass. Existing landing sequence mobile QA passes. docs/CABINET_ENTRY_2026-12-04.md records source and rationale.

## Large animated team-trial CTA — 4 December 2026 — current

Published main https://4e34c9c3.tacivora.pages.dev. Custom-domain production checks passed at1440/390: sequential mask reveal, fixed button text,64px height, hidden CTA inert until readable, keyboard Enter opens /pilote, no JS errors. Report artifacts/ending-cta-release/production-cta.json. Fractional scroll positions require .01% tolerance near .93; at1 masks fully open.

User requested a large button and an original reveal after the Headroom sequence. The ending keeps its caption, then reveals a 360×64px blue pill from its center with a separate stationary text mask. Same /pilote link, no arrows. Label is keyboard/click enabled only once readable; native reverse scrolling reverses the masks. Hover deepens the solid blue. Short screens and reduced motion show the complete button immediately, without continuous motion. Footer mark remains72px, Security112px and hero/footer flats unchanged.

Release artifacts/ending-cta-release/site derives from approved-grid-release/site (7fe836e3); prepared with scripts/prepare-ending-cta-release.mjs. Only index.html and landing-start.js/css differ, 527 files remain byte-identical. Cache key8d2868b59e. JS syntax/secret scan530 files/19 known values pass. Existing grid QA passes1440/390/320×1000 and390×650; stationary text, native pin/reverse/release, no overflow/errors, focusable CTA and reduced-motion behavior confirmed. Screenshots reviewed.

## Approved Headroom sequence and smaller footer mark — 4 December 2026 — current

Published main: https://7fe836e3.tacivora.pages.dev. Custom-domain production grid QA passes1440/390, and footer72px versus Security112px confirmed at both widths. Reports production-grid/checks.json and production-mark.json in artifacts/approved-grid-release.

User explicitly approved publishing the e4a85adc preview by screenshot and requested a smaller footer RGPD mark. This supersedes historical preview-only instructions below. Release artifacts/approved-grid-release/site derives from the accepted luminous-sync/site; never roll back to the old preview baseline. Exact start-7 JS/CSS are integrated, no noindex tag is added. Footer mark width 72px (ring64, stars14, label12); Security remains112px. No backend or account bundles changed. Script scripts/prepare-approved-grid-release.mjs, cache version468a5aad2d. 500 baseline files byte-identical, 28 changed (HTML cache references and mark CSS), two presentation files added.

Local grid QA passes1440/390/320: central-cell origin, pinned growth, stationary text, reverse/release, spacing, reduced-motion fallback, no arrows/overflow/JS errors. Shared-header/flat-blue QA passes six cases at1440/390. Secret scan530 files/19 known values clean. Evidence artifacts/approved-grid-release.

# TACIVORA — AI technical handover

Published main: https://3adf2c6b.tacivora.pages.dev. Custom-domain production QA passed all six Home/Security/Pricing cases at 1440/390; evidence artifacts/luminous-sync/production-qa/checks.json.

## 3D RGPD, shared navigation and flat Luminous Blue — 4 December 2026 — current

User rejected flat SVG appearance and asked for actual 3D, public navigation synchronized with home, and uniform blue instead of the hero/footer-frame gradients. New generated asset `public/brand/rgpd-star-3d.png` (192², transparent PNG, 36,578 bytes) is reused twelve times by `PrivacyMark` with deterministic clock positions, in footer and Security. The first generated full wreath had eleven stars and is NOT used. Original single-star generation saved to artifacts/luminous-sync. Do not describe the new asset as vector or flat facets.

Shared deployed header was already one component, but route-specific CSS forced white outlined navigation on Security/Pricing and the pricing header had a different CTA/menu. `public/public-shell.css` now shares gray navigation styling across all public routes, preserving the existing fold-on-scroll behavior. The shared header component is narrowly patched for the same demo CTA and trial menu item on Pricing. Source PublicShell imports the shared CSS. Important: dirty source MarketingChrome uses a different unpublished tv-header design; do not rebuild all source or replace the accepted public header with that pending design. Full Vite remains blocked by pre-existing missing landing-relay.css.

Hero `.pv-hero` and blue footer wrapper `.lt-footer-frame` now use only #172CC0, without background image/gradient/noise; footer white panel and product device reflections stay intact. This is a digital sample from the user's previously supplied WGSN sculptural reference, not an official RGB conversion of Coloro 125-28-38. User's WGSN blog returns 403; official WGSN/Coloro search content confirmed the physical code only. No official hex is asserted.

Prepare: scripts/prepare-luminous-shell-release.mjs, release artifacts/luminous-sync/site, baseline gdpr-mark-release/site (6a552191). Actual diff: 482 files identical, 30 changed, 16 added including versioned modules. Changed modules AND reverse import closure get fresh URLs, old module URLs remain available. CSS and disclosure-script URL versions also refresh, so existing browsers cannot mix old navigation with new styling. Current cache key 439f57bd1b; prepare is deterministic across repeats. Existing backend/privacy agreement text/prices unaffected. Local and preview (8187b05b) QA passes at 1440/390 on Home/Security/Pricing/FAQ/Privacy: matching navigation measurements at rest and scroll, demo CTA, menu/Escape, no overflow/errors, twelve loaded stars and flat blue. TypeScript, JS syntax and secret scan (528 files/19 known variables) pass. QA in artifacts/luminous-sync.

## Cobalt RGPD star emblem — 4 December 2026 — current visual

Published production deployment `https://6a552191.tacivora.pages.dev` (main). Custom-domain QA at 1440/390 passes for both image placements, privacy links/cookies and no overflow or browser errors; report in `artifacts/gdpr-mark-release/production-qa/checks.json`.

User explicitly requested the supplied twelve-star ring reference recolored to site blue and placed in footer and Security. `public/brand/rgpd-cobalt.svg` is a deterministic scalable vector with cobalt faceted stars, transparent background and no certificate claim. `PrivacyMark` renders the image with RGPD below, linking to the existing explanatory privacy section. Footer uses this component; Security adds it alongside the Protections en place heading. The earlier plain outlined text mark is replaced. Existing certification wording and provider/legal facts are unchanged.

Release directory: `artifacts/gdpr-mark-release/site`; prepare script `scripts/prepare-privacy-disclosure-release.mjs` now emits revision 3 and copies the shared SVG. Compared with prior accepted `gdpr-disclosure-release/site`, 482 files remain identical, 29 change (HTML/cache references, bridge and CSS) and only the SVG is added. No backend or unpublished landing-preview changes. Local QA at 1440/390 passes, including loading of the shared SVG in both placements; screenshots in `artifacts/gdpr-mark-release/qa`. TypeScript and script syntax pass; 512 files scanned against 19 known secret variables with no matches. Privacy navigation QA waits for network idle after footer navigation so that assertions inspect the settled client render.

## GDPR operations and public disclosure — 4 December 2026 — current

User requested complete GDPR work and a GDPR logo. User confirms no real client folders yet, monitored `contact@tacivora.com`, administrative MFA on Vercel/Supabase/Clerk/Netlify/Proton, and accounts operated for Marcus Bonnafis EI with authorized administration. Cloudflare API initially returned MFA false; after user action, GET /user confirmed true at 07:37:44 UTC. Other MFA remains operator-declared, not independently verified. Clerk production instance read via existing SDK `client.instance.get()` without reading users.

Public production is now `https://35c901b2.tacivora.pages.dev`, main, custom-domain checks passed 1440/390. `artifacts/gdpr-disclosure-release/site` derives from the previously deployed GDPR release, preserves 482 files and changes 28 plus one CSS file. It updates privacy and security explanations and adds a factual footer `RGPD / Protection des données` link. No stars/seal/certified/compliant claim. Notice explicitly explains that this mark is not CNIL/certifier certification. The accepted landing design remains; do not promote the unapproved scroll preview. Preparation script renders isolated components; strip React image preload hints before selecting the rendered main. Full source Vite remains blocked by pre-existing missing landing-relay.css.

Cookie/network footprint checked on home/demo/login/signup/privacy, fresh browsers without accounts or forms: no known optional analytics/ad hosts detected; Clerk Protect/security hosts and cookies documented, including observed client identifiers ~400 days, bot cookie ~30 minutes and session _cfuvid. Report in artifacts/compliance-2026-12-04/footprint. Provider public-source archive includes 20 pages/PDFs and SHA manifests. Clerk Trust Center inline publicAccess list recovered into clerk-public-subprocessors.json (18 entries). Worker relay settings: logpush false, observability null, AI + secret bindings, no content-storage bindings. These are bounded observations, not proof of no supplier processing.

Operational GDPR pack is in docs/conformite/2026-12-04: SYNTHESE_PORTEUR, EXPLOITATION_RGPD, FOURNISSEURS_ET_TRANSFERTS, EVALUATION_DPO_AIPD, INTERETS_LEGITIMES, private empty CSV trackers. Several provider DPAs are incorporated by terms; do not insist on a separate signature automatically. Checkly terms point to /privacy as DPA but that page is a privacy policy: real open contract issue. User explicitly authorized sending the prepared request to support@checklyhq.com. Sent via connected Gmail marcus.bonnafis@gmail.com; tool confirmed SENT, message/thread 1a2400ef8bec1e5c. No paid offer, obligation or plan change requested. Await actual response before treating DPA as obtained. No ISO/GDPR certificate or global compliance attestation obtained. AIPD remains case-specific before real AI/cross-source use; no future human practice fabricated.

Client secret scan expanded to include .env.netlify.local and relay/blob tokens; 511 files, 19 secret variables checked, no matches. TypeScript, syntax and browser checks passed; backend unchanged since v54 and prior 28 security/integration tests remain relevant. Public docs/cookies/footer QA evidence is in disclosure-browser, disclosure-hosted, disclosure-production.

## GDPR implementation — 4 December 2026 — current scope

Published production static deployment: `https://c2e79761.tacivora.pages.dev` (main), with custom-domain browser checks passing at 1440/390 and without JavaScript. API v54 fetched back and matches submitted app bundle exactly. Public notice: `https://www.tacivora.com/confidentialite`. No paid certification claim or badge added.

User narrowed work to GDPR only after asking about ISO costs; ISO certification is deferred. No purchase, supplier acceptance or external message. API `tacivora-api` version 54 is now active: cabinet exports omit OAuth states and connector credentials; tenant-scoped retention and post-backup cleanup include expired temporary authorizations with one-day grace. Active grants/business data/quotas preserved. Before edits, local bundle matched deployed v53 exactly. 28 final tests pass without skips, including actual server routes against session-local temporary PostgreSQL tables. Browser QA at 1440/390 passes locally and on `4ae05941.tacivora.pages.dev`; current notice, cookies and navigation work without overflow or page errors. Report: `docs/conformite/2026-12-04/MISE_EN_OEUVRE_RGPD.md`.

Static release is `artifacts/gdpr-release/site`, prepared from the accepted auth-facade baseline. It preserves 475 files and changes only the notice delivery, account module references and three retention UI fragments. Do not deploy the full dirty source: Vite has a pre-existing missing `src/landing-relay.css`. The unapproved `.lr-start` preview remains absent. Current privacy source and retention UI source match these release changes. Keep supplier DPA/transfers, actual operating procedures and organizational decisions marked unverified; do not claim certified or globally completed GDPR compliance. Earlier preparation notes below are historical.

## GDPR and ISO 27001 preparation — 4 December 2026

After the user rejected documentary preparation as insufficient, an effective production review was performed: see `docs/conformite/2026-12-04/VERIFICATION_PRODUCTION.md`. Live Supabase table ACL/RLS and API refusals were checked; protected monitor confirms a recent backup. A new PostgreSQL retention test uses session-local temporary tables only, leaving persistent records untouched. Ten additional tests pass. Production client scan matches none of 16 known local secret values across 508 files. The pg_net placement warning remains: it is non-relocatable and its schema owner cannot be managed by the available role; do not drop/recreate it or bypass permissions to clear the warning. Actual contracts/transfers, MFA, organizational implementation and independent certification remain open. A concrete quote request is prepared, not sent. Do not equate this work with obtained RGPD/ISO certification.

The user requested actual RGPD/ISO 27001 work and supplied an operator screenshot matching `shared/data-agreement.json`: Marcus Bonnafis EI, SIREN 940355274, address already in that file. Public-register retrieval did not succeed; do not describe the screenshot as a verified current register extract. A preparation pack is in `docs/conformite/2026-12-04/README.md`, with evidence/gaps, updated GDPR register, proposed SMSI policies, initial risk register and certification closure criteria. Existing accepted agreements/receipts are unchanged. Historical November provider/register documents are explicitly marked as historical and point to the updated pack.

Current local source has technical safeguards but this review does not certify production, GDPR compliance or ISO readiness. Targeted local tests: 40 total, 39 pass, 0 fail, 1 PostgreSQL retention test skipped; report `artifacts/compliance-2026-12-04/tests.txt`. POSTGRES_URL was removed from the test process to avoid remote writes. Cloud multi-tenant, account MFA, actual backup/recovery, vendor contracts/transfers and operating records remain to verify. No production change, purchase, certification claim or message to a third party. Complete normative review/SoA, policy adoption, operational evidence, objective internal audit and management review remain necessary before independent certification.

## Landing design constraint — 4 December 2026

Do not add decorative arrows to this landing work: no CTA arrow suffixes, scroll-hint arrows or arrows between people. The user explicitly objected to their repeated use. For the new scroll sequence, visible text must stay at fixed coordinates and font sizes: do not transform or scale a parent containing text, replace carousel copy, tilt the container, or add translating entry animations. Only the separate blue cover layer may grow; text reveals by opacity in reserved positions.

Do not nest a folder icon inside a folder-shaped illustration. The user explicitly rejected that visual logic and the unexplained three-participant block. Keep one coherent dossier example, its instruction/source and a concrete check for the colleague who resumes it. The generated three-person portrait is also rejected.

## Headroom grid and central-card sequence — 4 December 2026 — CURRENT PREVIEW

Review URL: `https://e4a85adc.tacivora.pages.dev/#premier-dossier` (alias `https://landing-start.tacivora.pages.dev`). Hosted checks pass at 1440/390px with no browser errors; evidence is in `artifacts/landing-grid-hosted-qa/`. Production remains `d8adb553`, confirmed through the Pages project API after this preview deployment.

The user explicitly rejected the isolated square folder and asked to reproduce the Headroom reference much more closely with Tacivora information. The live Headroom `#edge` section and all seven new screenshots were inspected. Capture evidence and the reference-build plan are in `capture/headroom-reference/`; no Headroom code, font or asset is used by the website.

Version `start-7` now has the actual 5×3 white skeleton-card grid, the middle cell turning cobalt and growing forward, surrounding cells fading to .2, the first title revealing then fading to .3 as the second title appears, and a final caption. The folder silhouette is entirely removed. Initial cover bounds are measured from the real central grid slot, keeping the same center throughout. Only the surface and its decorative skeleton scale; all visible text remains fixed. No arrows or generated images.

Copy: “Commencez par un dossier.” then “Puis passez la main.” Central card: “VOTRE PREMIER ESSAI”, with three distinct native SVG icons and rows “Un dossier client”, “Une consigne et sa source”, “Un collègue qui reprend”. Caption: “Le test : retrouver quoi faire sans devoir vous appeler.” The plain `/pilote` link remains. The 288×216px card uses 24px inner margins (20px on the narrowest 320px screen) and 8px row gaps. The composition is capped at 760px with 120svh extra native scroll; reduced-motion and <=760px-high screens show the completed normal-flow section.

Local checks pass at 1440/1120/768/390/320×1000, 390×844, and 1120/390×650. They prove shared central-cell origin, 5×3 grid, ordered reveal, fading hierarchy, fixed text, reverse/release, regular margins, unwrapped rows, CTA focusability, no overflow, no reference-domain requests and no browser errors. Evidence: `artifacts/landing-grid-qa/`, `artifacts/landing-grid-mobile-qa/`, `artifacts/landing-grid-short-qa/`. All 507 baseline files except root index remain byte-identical; only the two presentation files are added. This remains a review preview; do not promote to production without the user's acceptance.

## Minimal almost-square dossier — 4 December 2026 — REJECTED PREVIEW HISTORY

Review URL: `https://4b3a38f5.tacivora.pages.dev/#premier-dossier` (alias `https://landing-start.tacivora.pages.dev`). The user rejected the wide folder, its appearance from nowhere, decorative sheets, document illustration and cluttered text. The same dossier is now visible from the beginning as a white, almost-square surface labeled Atelier Lumière. Its center stays fixed as it grows gently from 70% to 100% and turns cobalt. No new folder appears, and there are no surrounding papers, nested illustrations, generated objects or people.

The final dossier is 440×462px on desktop, proportional on smaller screens. It has 48px horizontal padding on desktop and 24–28px on mobile. Content is reduced to the client name, the Friday GED instruction, a text-only source filename, and the concrete question “Où trouver les pièces en attente ?”. No white inset box, extra explanatory sentence or redundant footer note. The second title is now “Testez la reprise avec un collègue.” All text reveals at fixed coordinates without scaling; the cover alone changes size/color.

Version `start-6` pins a 660px composition with 720px extra native scroll. Screens <=760px high and reduced-motion mode use the completed composition in normal flow. Local checks pass at 1440/1120/768/390/320px, plus 1120×650 and 390×650. They verify the initial white visible surface, continuous center and gentle growth, final cobalt surface, near-square proportions, side margins, fixed text, reverse/release, no images/arrows and no overflow. Evidence: `artifacts/landing-square-qa/` and `artifacts/landing-square-short-qa/`.

The builder excludes all three generated start images and preserves the 507 baseline files except root index byte for byte. Only the two presentation files are added. Hosted checks also pass at 1440/390px with no browser errors; evidence is in `artifacts/landing-square-hosted-qa/`. This remains a review preview, not production approval. Production remains `d8adb553`, confirmed after preview publication. Details: `docs/LANDING_SQUARE_DOSSIER_2026-12-04.md`.

## Single client dossier and takeover check — 4 December 2026 — REJECTED PREVIEW HISTORY

Review URL: `https://81efa98d.tacivora.pages.dev/#premier-dossier` (alias `https://landing-start.tacivora.pages.dev`). The user rejected the nested folder and generic third roles column. The single blue folder now IS the dossier Atelier Lumière. It contains a white instruction note about checking the GED folder “Pièces à recevoir” on Fridays, the source “Procédure de collecte.pdf” with the existing generated paper image, and a concrete trial question: “Où trouver les pièces en attente ?” The colleague should retrieve the instruction and open its source. Headline 2 is “Vérifiez qu’un collègue peut le reprendre.” No number of participants is imposed.

The small folder image and seed are removed, the generic participant grid is gone, and only `public/brand/start-source.webp` is used (16,760 bytes). The rejected folder and portrait WebPs are excluded from public/preview; original PNGs are history only. No new generation. The original source image prompt is recorded in `docs/LANDING_ILLUSTRATED_START_2026-12-04.md`. Current details: `docs/LANDING_SINGLE_DOSSIER_2026-12-04.md`.

The builder uses `start-5`, preserving all 507 baseline files except root index byte for byte. The reveal still pins the 600px composition, scales only the separate blue cover and reveals fixed-position content by opacity. No arrows or faces. Local checks pass at 1440/1120/768/390px and final hosted checks at 1440/390px, including absence of a nested folder and participant diagram, source/question coherence, fixed text, reverse/release, reduced motion and containment. Both rejected image assets are absent from the deployment directory. Production remains d8adb553, confirmed after preview publication.

## Illustrated first-trial kit — 4 December 2026 — REJECTED PREVIEW HISTORY

Current review URL: `https://734d33d5.tacivora.pages.dev/#premier-dossier` (alias `https://landing-start.tacivora.pages.dev`). The user found the text-only folder insufficiently understandable and asked for generated visuals. Two built-in-generated transparent object cutouts are used: `public/brand/start-client.webp` (client folder) and `start-source.webp` (consigne/source documents). Three participants are represented only by the words Transmet, Relit, Reprend. **The generated three-person portrait was explicitly rejected: do not use it.** Its WebP is removed from public and from the preview; the processing script now only prepares client/source. Do not add a stock-style group portrait or generated faces to this section.

The single blue folder now contains three labeled items, with an example consigne: “Vérifier les pièces du vendredi” and its associated procedure. Desktop has open columns, mobile compact rows. The title and native scroll reveal remain; text and images reveal by opacity without shifting/scaling, and no arrows are added. The cover alone scales. The three-role text replaces the rejected photo. Sources/prompts and processing details: `docs/LANDING_ILLUSTRATED_START_2026-12-04.md`. Original PNGs are kept under `artifacts/start-visuals/original/`; the team PNG is rejected history only.

The builder uses `start-4`, preserves all 507 baseline files except root index byte for byte, and adds two presentation files and two WebP assets (33,760 bytes total images). Final hosted checks pass at 1440/390px, including two loaded images, no portrait element, three written roles, no arrows and fixed text coordinates. Production remains d8adb553, confirmed after preview publication. The app/account pages and approved login image are unchanged.

## Central dossier reveal — 4 December 2026 — PREVIOUS PREVIEW

Review URL: `https://db4d690e.tacivora.pages.dev/#premier-dossier` (alias `https://landing-start.tacivora.pages.dev`). The user rejected the first two-column blue panel, its arrows and moving text, providing Headroom scroll captures as a motion reference. New `public/landing-start.js` / `.css` replace that version with a gray editorial composition: first headline reveals, a central cobalt folder cover grows, the second headline appears, then the fixed-position folder text reveals. There are two quiet printed sheets in the background, no generic grid of identical cards, no tab navigation or scroll hint. The final plain link leads to `/pilote`. The title, folder content and parent have no transform or keyframe animation. Only the SVG cover scales, finishing before the text appears.

The 600px composition uses 720px of extra native scroll, pins at 104px desktop / 88px mobile, reverses naturally and releases afterward. At viewport heights <=700px or with reduced motion, it displays the completed composition in normal flow. `tests/landing-start.browser.mjs` measures the title/content coordinates at seven scroll positions, checks cover growth, no text scaling, reverse/release, no visible arrows or carousel buttons, reduced motion and containment. Local checks pass at 1440/1120/768/390px. Hosted short-screen checks pass at 1120x650. Details: `docs/LANDING_REVEAL_2026-12-04.md`.

The preview still copies `artifacts/auth-facade-release/site`; all 507 baseline files except root index are byte-identical. The builder references version `start-2`. Hosted reveal checks also pass at 1440/768/390px, including fixed text coordinates and no visible arrows. Production remains d8adb553, confirmed after deploying this preview. Do not publish the rejected first candidate to production.

## Compact getting-started sequence — 4 December 2026 — REJECTED PREVIEW HISTORY

The user requests a compact cobalt getting-started section with a visual pinned while scrolling changes its content. Review URL: `https://aab2e7aa.tacivora.pages.dev/#premier-dossier` (alias `https://landing-start.tacivora.pages.dev`). The new section is inserted before `.pv-offer`; it adds choosing a first dossier, retaining existing tools, and testing the three roles together. It does not replace the four process cards, sources, animated tour, matrix, trial gallery or footer. New `public/landing-start.js` imports `landing-sources.js`, and `landing-start.css` scopes its presentation. Desktop panel height is 520px with only 540px of native scroll travel for the three stages; it reverses when scrolling upward and releases afterward. No wheel/touch interception or scroll lock. At widths <=700px, heights <=640px and with reduced motion, it uses normal flow and three manual controls; keyboard arrow/Home/End selection is supported. Small mobile layout is about 716px tall. Docs: `docs/LANDING_START_2026-12-04.md`.

Preview folder: `artifacts/landing-start-preview/site`, copied from current production `artifacts/auth-facade-release/site` by `scripts/prepare-landing-start.mjs`. All 507 baseline files except root index are byte-identical; only two presentation files are added. The preview homepage has noindex metadata. Local new-interaction checks pass at 1440/1120/768/390px, hosted checks at 1440/768/390px. The existing source regression also passes at 1440px, preserving its three modes, marquee and chapter logo persistence. Production remains d8adb553, confirmed after the preview deployment. Do not publish this candidate to main without the user's approval of the preview.

## Approved login image applied — 3 December 2026 — CURRENT PRODUCTION

The user approved applying the luminous blue metallic facade to login and signup. Published production is `https://d8adb553.tacivora.pages.dev`, served at `https://www.tacivora.com`. Current complete release baseline: `artifacts/auth-facade-release/site`; use it for subsequent releases. Prepared by `scripts/prepare-auth-facade-release.mjs` from cbafc73a's `artifacts/landing-sources-release/site`. Only `brand/auth-glass-brett-sayles.jpg` changes; all 507 other files, HTML, CSS and JavaScript are byte-identical. Its existing URL is retained for compatibility, but now contains the approved generated facade converted to JPEG quality 94 at native 1122x1402, 372021 bytes. The old photo is backed up outside the deployed site. The response is revalidated (`max-age=0, must-revalidate`). The public source asset is updated too, so subsequent builds use the new photo without component changes. No auth behavior changes. Details: `docs/AUTH_FACADE_APPLIED_2026-12-03.md`.

## Login image direction — 3 December 2026 — APPROVED DESIGN HISTORY

The glossy abstract sculpture was rejected as too abstract. The user wants the original metallic office-building facade, recolored in the saturated luminous blue of the second proposal. Built-in image editing produced `public/brand/auth-facade-luminous-blue-proposal.png` from the actual original `auth-glass-brett-sayles.jpg`, with `auth-luminous-blue-proposal.png` used only as a color/light reference. The result preserves facade panels, thin structural joints, fasteners and sky reflections in a portrait composition. Visually inspected: cobalt/ultramarine, bright upper reflections, quieter dark lower area, no text or UI artifacts. Proposal only: no source references changed and no deployment performed for this image. Production stays cbafc73a. Prompt and saved path: `docs/AUTH_FACADE_BLUE_PROPOSAL_2026-12-03.md`.

## Approved landing published — 3 December 2026 — PREVIOUS PRODUCTION

The user approved publishing the rest of the landing while a new login visual is proposed. Current production is `https://cbafc73a.tacivora.pages.dev`, served at `https://www.tacivora.com`, canonical deployment confirmed through the Pages project API. Current complete release baseline: `artifacts/landing-sources-release/site`; use it for subsequent releases. Prepared by `scripts/prepare-landing-sources-release.mjs` from approved preview `e58b52e7`, removing the homepage-only preview noindex and excluding its unapproved image asset. Preserves all 503 production baseline files except root index byte for byte, plus four approved presentation files. Source checks pass against the public domain at 1440/390px; four-card/tour regression passes at 1440px. Details: `docs/LANDING_RELEASE_LUMINOUS_BLUE_2026-12-03.md`.

The pale glass login image was rejected. A revised saturated glossy cobalt/ultramarine proposal is saved at `public/brand/auth-luminous-blue-proposal.png`, generated from the user's material/color reference. **Not applied to login/signup and not included in production.** Login/signup retain their original image. IA terminology remains unchanged.

## Source section refinement — 3 December 2026 — APPROVED PREVIEW HISTORY

Current review URL: `https://e58b52e7.tacivora.pages.dev/#produit` (alias `https://landing-sources.tacivora.pages.dev`). Based on the accepted four-step preview `50c4568c`; production remains `78a1b5bf`, confirmed through the Pages project canonical deployment after publishing this preview. Hosted source checks pass at 1440/768/390px; local checks also include 1120px, with minimum checked source text contrast 5.45:1.

New `public/landing-sources.js` / `landing-sources.css` simplify source tabs and remove the visible repetitive explanation, preserve the two scrolling connector rows and source interactions, place dates and the uncertainty notice alongside each other, use two-column quotations, darken faint text and remove excess vertical height. The top navigation matches #EFEFEF; QR/mobile label frames are removed and the guide button is raised. The animated AI chapter reuses existing real provider logo files alongside its four names. The term IA is unchanged, as the user requested an opinion only. The user chose an AI visual proposal: `public/brand/auth-blue-proposal.webp` is generated and included as a separately viewable asset, **not applied to login/signup**. All 505 baseline files except the homepage entry are preserved byte for byte. Preparation: `scripts/prepare-landing-sources.mjs`. Checks: `tests/landing-sources.browser.mjs`; accepted four-card/tour regression also passes at 1440px. Details and image prompt: `docs/LANDING_SOURCES_2026-12-03.md`.

## Four-step refinement — 3 December 2026 — ACCEPTED BASELINE

Current review URL: `https://50c4568c.tacivora.pages.dev/#fonctionnement` (alias `https://landing-steps.tacivora.pages.dev`). Hosted checks pass at 1440/768/390px; local checks also include 1120px. Checked overview text contrast is at least 5.37:1. Production is still `78a1b5bf`.

The user rejected the broad narrative proposal, retaining its hero title and the dossier-scale headings. Preserve the existing landing variety, especially the video, AI, connector comparison and animations. The current review candidate is `artifacts/landing-steps-preview/site`, based directly on production `artifacts/pricing-distinction-release/site`. New `public/landing-steps.js` and `landing-steps.css` refine only the four process cards plus approved headings. Desktop has four square illustrations with text below; tablet has two columns and mobile one. Existing photos and the mobile screenshot are unchanged. New inline SVGs use a document/pencil for capture, paperclip/document, calendar/clock and person/assignment for tasks, and a document/magnifier for review. The save card contains one small check, and task icons do not reuse it. All 503 baseline files except the homepage entry are preserved. `tests/landing-steps.browser.mjs` verifies the layouts, proportions, containment, contrasts, four animated chapters, AI video and source interactions. See `docs/LANDING_STEPS_2026-12-03.md`. This is a preview only; production remains `78a1b5bf`.

## Homepage narrative proposal — 3 December 2026 — PREVIEW ONLY

Rejected except its hero copy and dossier-scale headings. Do not publish or reapply its replacement story sequence or new AI images.

Review URL: `https://0822cfab.tacivora.pages.dev` (alias `https://handover-story.tacivora.pages.dev`). Hosted checks passed at 1440 and 390px; local checks also include 768px. New narrative text contrast is at least 4.66:1 in the tested states.

The user asks to show how the product meets a concrete need, with fresh AI-generated images and less repetition. A review candidate is in `artifacts/handover-story-preview/site`, prepared from the production baseline `artifacts/pricing-distinction-release/site`. Its new `landing-story.js` and `landing-story.css` follow Camille's absence and Thomas's takeover of Atelier Lumière through one consigne, the existing date-source comparison and an interactive checklist. Two generated WebP assets are in `public/brand/handover-absence.webp` and `handover-dossier.webp`. The old intro cards, feature tour and duplicate final CTA are hidden in the candidate; the matrix, gallery, footer and theme remain. All 503 baseline files except the homepage entry are preserved. No production deployment of this candidate has been performed. Current production remains `78a1b5bf`. See `docs/HANDOVER_STORY_PROPOSAL_2026-12-03.md` for prompts, assets and checks. Use `tests/handover-story.browser.mjs` for this candidate; historical landing tests expect the old intro tour.

## Latest pricing adjustment — 3 December 2026

The user found the two light pricing cards too similar. Essentiel now stays white; Équipe is solid #0047FF with white text and a white/blue button. The generic line icons are replaced by original layered SVG dossier illustrations in `public/brand/offer-essentiel.svg` and `offer-equipe.svg`, applied decoratively through `public/public-theme.css`. Mobile cards stack below 600px with full labels. The latest complete release is `artifacts/pricing-distinction-release/site`, prepared from `artifacts/secondary-theme-release/site`; use this latest baseline for future work. All HTML bodies, prices, actions and JavaScript bundles are preserved. Preview `3756ce3a` passed at 1440/768/390px with minimum observed text contrast 6.18:1. Production deployment is `78a1b5bf`. See `docs/PRICING_DISTINCTION_2026-12-03.md`.

## Latest secondary page decision — 3 December 2026

The requested public theme now covers only Tarifs, Sécurité, Pilote and FAQ. The user canceled earlier requests for cookies, loading, other pages and account screens. `public/public-theme.css` adds the homepage palette to these four existing page classes, fixes the unreadable Team pricing card, and keeps content and behavior intact. It also makes the public chat launcher white with a blue speech bubble; the conversation panel stays unchanged. Browser icons now use the approved blue symbol (SVG, PNG, three-size ICO and Apple icon). The complete current release is `artifacts/secondary-theme-release/site`, prepared from `artifacts/grain-landing-release/site`; use it as the next release baseline. Preview `9ef5a780` passed all four pages at 1440/768/390px. Production deployment is `937a388f`. All 27 HTML bodies, 281 JavaScript files and application behavior are preserved. See `docs/PUBLIC_THEME_2026-12-03.md` and `tests/secondary-theme.browser.mjs`.

## Latest homepage decision — 3 December 2026

Keep the restored base composition. The user now explicitly requests #0047FF with a fine-noise gradient for the hero and footer surround, #EFEFEF page background, white cards, #F3F3F1 demo insets with shared dossiers inverted, light presentation overlays, a white screenshot trial section, and removal of the homepage permissions block. This is implemented by `public/landing-grain.css` and two small overview illustration changes in `landing-tour.js`. The current complete release is `artifacts/grain-landing-release/site`, prepared from `artifacts/base-logo-rollback-release/site`; use it as the baseline for subsequent work. Do not reapply the rejected reference composition or the old solid-blue stylesheet. Software changes are deferred; its bundles and all existing device/photo/screenshot assets remain unchanged. See `docs/LANDING_GRAIN_2026-12-03.md`.

## Latest homepage decision — 2 December 2026

The user rejected the Headroom-inspired redesign and requested a rollback of both that redesign and the preceding electric-blue palette. The active complete release is now `artifacts/base-logo-rollback-release/site`, prepared from the pre-change production baseline `artifacts/onboarding-simple-release/site` (b6d51ac3). Its only difference from that baseline is the retained blue logo at `brand/tacivora-symbol.svg`; the other 495 files are byte-identical. `public/landing-tour.js`, `landing-value.js`, `landing-matrix.js` and the source entry stylesheet links have been restored accordingly. Do not reapply `landing-blue.css`, `landing-reference.css` or the reference installer. Historical redesign files/reports are retained as inactive history. For future releases, use this complete restored release as the baseline, not the rejected blue/reference releases.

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
