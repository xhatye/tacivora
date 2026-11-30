# Tacivora — Premium homepage, 4 November 2026

## Follow-up: coherent public presentation and closer reference composition

The homepage, pricing, security, help, contact, privacy, legal and guided-discovery pages now use the same `MarketingHeader` and `MarketingFooter`. Home anchors are absolute `/#fonctionnement` and `/#produit` so they work from secondary pages. Pricing and security show an active-navigation indication. A single shared component owns the wordmark, navigation links, buttons, compact state and mobile menu rather than duplicated markup.

Homepage composition refined after additional reference captures: edge-to-edge photographic hero, full-width step scene with original photography, centered inclusion table, three editorial use-case panels, existing six original product illustrations, and a three-view offer gallery. Real scenario links lead to the guided discovery. No borrowed testimonials, ratings, team credentials or claims added. Original generated editorial photo saved as `public/brand/cabinet-premium-editorial.jpg`.

Local production-build verification: **24 page/viewport combinations**, 8 routes × 390/768/1440. All have exactly one shared header, one shared footer and one H1; no horizontal overflow, browser exceptions or HTTP asset errors. Verified mobile menu, Escape, product-step switch, offer-gallery next and FAQ opening. Evidence: `capture/superpower/unified/verification.json` and screenshots. Source patterns are documented by `source-includes.png`, `source-editorial.png`, `source-offer.png`. Differences are deliberate brand/content adaptations; there is no pixel-parity claim.

The historical first-pass deployment below is superseded by the follow-up release entry when published.

Reference: https://superpower.com/ — reference-build lane. Original Tacivora content, Mona Sans, glacier accents and generated cabinet photography. No Superpower brand, copy, photos, video, customer claims, medical claims or code reused. The previous report below is historical.

Published READY: `dpl_8AK264pa6M1qZWcKSfvmZXAup7H2` on https://www.tacivora.com/.

| Section | 390 | 768 | 1440 | Verified behavior |
|---|---|---|---|---|
| Header / hero | pass | pass | pass | Compact sticky header, original photo, mobile menu and Escape |
| Process | pass | pass | pass | Four interactive steps, corresponding copy and image |
| Six features | pass | pass | pass | SVG illustrations, asymmetric desktop grid, stacked mobile cards |
| Source trace / benefits / offer | pass | pass | pass | Original content, retained 149/299 EUR HT pricing, real route links |
| FAQ / CTA / footer | pass | pass | pass | FAQ expansion, visible focus styling, demo and account routes |

No pixel parity target applies: this is an adaptation of presentation patterns to another business. User visual review remains the aesthetic acceptance criterion. Source observation and plan: `capture/superpower/plan.md`. Production browser checks: `capture/superpower/verification.json`, screenshots at each width. Built with TypeScript/Vite; no page errors, broken images, HTTP errors or horizontal overflow at the three widths. Runtime homepage requests only to www.tacivora.com. Reduced motion supported; decorative animation deliberately restrained. No reference video, testimonial wall, fabricated ratings, clinician credentials or membership checkout reproduced.

Health 200, private state 401, demo/pricing/security/sign-in/sign-up 200. `realDataAllowed=false` retained. Client secret scan: 46 files, 12 sensitive values checked, none present. This is a presentation release; it does not claim real-data launch readiness or improved conversion without measurement.

---

# Tacivora v0.15 — Homepage reference-build report

Date: 29 October 2026. Reference: https://www.pennylane.com/fr/expert-comptable.

This is a **reference build**, as requested: Pennylane's section and interaction patterns inform a fresh Tacivora page. It is not a pixel-identical reproduction. No Pennylane copy, brand, customer claims, fonts, illustrations, tracking or account pages are reused. User review of the visual result remains the aesthetic acceptance step.

## Evidence

`capture/source/` holds browser screenshots at 390, 768 and 1440 px. `capture/survey.json` records observed type, spacing, breakpoints and asset URLs, all marked third-party and not for reuse. `capture/interaction-probes.json` records settled hover and focus values. The source's robots file and sitemap were read; only the requested homepage was captured, without authentication or crawling the sitemap.

The in-app browser timed out. The explicitly invoked skill's Playwright capture route succeeded using an isolated headless browser, without personal sessions. Capture scripts and research files are excluded from deployment.

## Patterns and deliberate differences

| Pattern | Observed reference | Tacivora adaptation |
|---|---|---|
| Opening | Split layout with prominent product diagram; measured hero height 719 px at 1440 | Large original six-function passation diagram; measured hero about 716 px, white/gray background and glacier accents |
| Navigation | Compact header, grouped navigation, audience switcher | Compact sticky header and working mobile menu; one audience, existing public routes |
| Product explorer | Nine illustrated category tabs and wide detail panel | Six tabs for Tacivora's existing handover functions; original vector illustrations and live keyboard navigation |
| Situation/trust cards | Varied bento blocks and photographic elements | Asymmetric departure, absence and arrival cards, with project-generated editorial illustration and matching scenario links |
| Proof and ecosystem | Customer logos, testimonials, integrations and company certifications | Product source/validation chain, provider references, existing published research and real help pages; no invented client proof |
| Final CTA/footer | Large closing product visual and broad navigation | Original dossier card and four-column footer linking only to existing Tacivora pages |

## Verification

| Section or behaviour | 390 | 768 | 1440 | Checks |
|---|---|---|---|---|
| Header/navigation | Pass | Pass | Pass | Menu opens/closes, anchors work, sticky position checked |
| Hero diagram | Pass | Pass | Pass | Six shortcuts select the corresponding product tab |
| Product explorer | Pass | Pass | Pass | Six states, left/right/Home/End keyboard operation, labelled panel |
| Situation cards | Pass | Pass | Pass | Each opens its matching fictional example |
| Interactive demonstration | Pass | Pass | Pass | Three scenarios, four stages, source expansion |
| Sources/devices/trust | Pass | Pass | Pass | Images load, supplied device frames preserved |
| Research/calculator | Pass | Pass | Pass | Study tabs, estimator inputs and expected arithmetic |
| FAQ/footer | Pass | Pass | Pass | Six accordions, existing navigation targets |
| Document width | Pass | Pass | Pass | No horizontal page overflow |
| Browser errors | None | None | None | Console and page errors collected |
| Reference-domain requests | 0 | 0 | 0 | No Pennylane dependency in the rebuild |

Mona Sans was observed at all sizes. A scale-2 opening capture checks vector/text sharpness. Visible focus uses a 3 px outline; the skip link appears at y=8 when focused. Decorative orbit motion and panel entrances are disabled under reduced motion (observed animation count: zero). Primary button hover lifts by 2 px over 0.2 s. A gray overlay on the glacier gradient improves white-label contrast while preserving the accent family. This is a focused accessibility check, not an independent accessibility certification.

The production build passed. The 93 regression tests passed with zero failures or skipped tests on temporary fictional spaces. A client scan checked 44 files against 12 known sensitive values without finding a leak. No backend, authentication, payment or real-data permission was changed.

## Asset provenance

- Name, symbol, original interface illustrations and new diagram: Tacivora project assets/code.
- Mona Sans: existing self-hosted font with OFL and author files retained in `public/fonts/`.
- Interface icons: existing Lucide dependency.
- Editorial collaboration illustration: previously generated for Tacivora; not represented as a real customer testimonial.
- France icon and device frames: files supplied by the user; third-party licence provenance was not independently verified. No competitor asset was substituted for them.
- Original MacBook frame remains 800 × 489; the frame has not been represented as a newly sourced higher-resolution asset.

## Reproduce

`npm run build`, start Vite's production preview on port 5174, then run `node --use-system-ca capture/verify.mjs`. `capture/source.mjs` records the reference; `capture/probe.mjs` records interaction states and the scale-2 visual check. Browser tooling lives under `capture/tools/` and is not an application dependency.

## Scope retained

Real dossier use remains disabled. Existing 149/299 € HT prices, deferred payments/billing, production Clerk configuration and current legal/operator boundaries remain unchanged. The redesign is not evidence that the real-data pilot prerequisites have been completed.

## Published release

Deployment `dpl_9onDKdMToCgoH7kCvqnUNCjuFhdh` reached READY and was promoted to https://www.tacivora.com. Rollback retained: `dpl_GPznVN8JR3dbc8RdT59BYbAZY2bC`. The complete homepage checks passed again on the public domain at 390, 768 and 1440 px; `capture/live/verification.json` and live screenshots record the result. The existing demo app also passed desktop/mobile rendering checks (`capture/live/app-verification.json`). Health returned 200 with shared storage and Clerk; anonymous private state returned 401.

## Visual variation update — 2026-10-30
Homepage-only CSS update: charcoal capability band/footer, lavender explorer, cyan/lavender situation cards, neutral demo band, stronger closing card and layered vector backgrounds. Mona Sans and existing product interactions retained. No backend, pricing, authentication or data-policy changes.
Build and client secret scan passed. Staged deployment: dpl_DEj4ck4D1cGPM34xHgHUeYUm5ZyY. Rollback: dpl_9onDKdMToCgoH7kCvqnUNCjuFhdh. Responsive evidence: capture/variation/.
Final deployment after tablet overflow correction: dpl_7UYeLwRYwGbMqxkKtYsFayt5D46H, READY and promoted to www.tacivora.com. Desktop 1440, tablet 768 and phone 390 interactions passed with no horizontal overflow, broken images or console errors. New evidence: capture/variation-final/ and capture/variation-live/. Full backend regression not repeated for this CSS-only change.

Follow-up release READY and promoted: dpl_7uJrtKV5XupKETs5gK16jLLX6i1s — https://www.tacivora.com/. Previous first-pass release remains available for rollback. Application gates unchanged. Client secret check47 files,12 sensitive values,none found.

Production verification completed:24 page/viewport combinations passed again on www.tacivora.com. Health200 with realDataAllowed=false; anonymous state401. Pricing and security proof screenshots saved in workspace outputs.

## Targeted visual correction — 4 November 2026
Removed the seven-row inclusion table. Replaced it with a compact fictional dossier preview with working consignes/points ouverts buttons. Removed the decorative browser bar from the step scene. All step images now keep their intrinsic ratio without max-height letterboxing. Grid columns account for their gap and use minmax(0,fr). Verified four step images at390,768,1440,1920: image width equals frame width, intrinsic aspect ratio retained, max-height none, no browser frame, no horizontal overflow or page errors. Evidence: capture/superpower/detail-fixes/verification.json and screenshots.

Targeted release READY/promoted: dpl_3K6tEu5yPTvM5ZwCDyWb7sLxDYx4 on www.tacivora.com. Prior release retained for rollback. Build and client-secret check passed; real-data restrictions unchanged.

## Typography alternative — Inter4.1
User requested a similar free typeface after NB International Pro licence requirement was identified. Inter4.1 variable WOFF2 is hosted in public/fonts with its original SIL OFL licence. Shared marketing chrome imports the typography layer for consistent home, pricing, security, legal/help/contact and guided-discovery pages. The wordmark remains Mona Sans. No customer/account data, pricing or real-data gates changed. Local font-load and layout checks at390/768/1440 are recorded under capture/superpower/inter/.

Inter release READY and promoted: dpl_9jmFJUuokMArHg27YSWttRXTLyGk, https://www.tacivora.com/. Main headings400; regular and other variable weights supported. Build and client-secret scan49files/12values passed. Official font and licence served locally.

## Application — 5 November 2026
See PARITY_WORKSPACE_SCRIBE.md for the Scribe reference build, tested states and deliberate differences.


## Login presentation refresh — 6 November 2026

Reference build for Tacivora only. The supplied Superpower screenshot informed the two-column proportions and minimal chrome; no Superpower login code, brand, image or typeface was copied. Own existing real photo and blue tint. No pixel parity target.

| Area | 390 | 768 | 1440 | Evidence |
|---|---|---|---|---|
| Login shell | Checked | Responsive form layout | Checked | capture/auth/ |
| Registration | Checked | Checked before photo-collapse breakpoint refinement | Same shared shell | Live mobile form inspected |
| Input feedback | Visible | Native Clerk | Visible | Invalid email prevented submission locally |

Production release dpl_JBE4wMLMomHq8U9nrnNkUyc8NNfW: READY, promoted to tacivora.com. Live login and signup forms rendered; live login console had no errors. Responsive photo hides below 900px; live 390px had no horizontal overflow. Build passed; 91 existing tests passed, four environment-dependent tests skipped. No secrets detected in client scan.

Clerk components retain verification, password/recovery controls, attribution, and existing signed-in/invitation redirect targets. No authentication settings, credentials or backend permissions changed. No real sign-in, new account or email-code dispatch was performed for this visual change. Nested verification/recovery screens were not independently exercised.

## Section Tarifs inspirée de Raycast

Référence de structure uniquement. Comparaison visuelle effectuée à 1440 px avec cartes, accès au comparatif et FAQ. Tacivora utilise deux offres mensuelles, sa marque, sa typographie, ses couleurs et ses textes. Les cartes restent côte à côte jusqu’à 320 px pour afficher les deux prix et leurs boutons dès l’ouverture.

| Contrôle | Résultat |
| --- | --- |
| Affichage sur le site publié | 320 × 568, 390 × 844, 768 × 800, 1280 × 720, 1366 × 768 et 1440 × 900 |
| Prix et boutons | Visibles sans défilement et hors de la bannière de cookies aux tailles vérifiées |
| Comparatif et FAQ | Lien d’ancrage opérationnel et FAQ vérifiée au clavier |
| Choix Essentiel ou Équipe | Offre et prix conservés du clic jusqu’au passage inscription → connexion en production |
| Création du cabinet et paiement | Contrôlés avec des réponses simulées jusqu’à la redirection Stripe |
| Nouvelle souscription après changement d’offre | 14 tests de facturation réussis, dont l’expiration de l’ancien lien et la création au bon prix |
| Publication | Netlify Free, version 6afe82daaa661b9e27ff82cb, accès documentaire ouvert |

Captures et résultats dans [capture/raycast-pricing](capture/raycast-pricing). Aucun compte de test ni paiement réel créé en production.
