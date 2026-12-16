# Tacivora public home • recovery candidate

This is an isolated source entry for **/**, not a production release or a replacement for the entire application. No deploy hooks, API credentials or precompiled production JavaScript are required. No account, payment or AI calls are needed to render the page.

## Build and integrate

Use the recovered application's locked dependencies (Node 24.24.0, Vite 7.3.7, React 19.2.9). This subdirectory can resolve its dependencies from the parent application's node_modules. From the landing directory, run `npm run build`. Vite compiles the SSR entry to .ssr, renders the editable LandingPage into the HTML template before the browser build, then emits the interactive browser build into dist. Do not commit .ssr, node_modules or dist. Keep the recovered application’s root package lock. The package here is a scoped build harness, not a standalone dependency lock.

Use the generated dist/index.html at / and its assets at the site root. Preserve the workspace entry at /demo and the original source entries for pricing, pilot, legal and other routes. Resolve any shared assets by hash; do not overwrite a different file of the same name. The landing build alone does not implement those other routes. Use loopback HTTP for the review copy; file:// is not supported. The current review has no connected services. The public assistant would otherwise call the host's /api/ route; keep it disconnected while reviewing. Do not use the generated bundles as editable source.

## What was recovered

- The Nov 26 historical PremiumLanding and MarketingChrome and supporting styles provide the original layout. Supporting React files, the Brand component extracted from ui.tsx, main styles and typed dependencies come from the verified Dec 2 workspace tree. The native-scroll release does not install wheel inertia.
- Final hero headline, description, booking button and eligibility notice are declared in React, not patched into HTML. They follow scripts/prepare-business-audit-release.mjs, shared/public-capabilities.mjs and the Dec 15 capture. PrivacyMark comes from the recovered source. Historical AiProvenance is not mounted: the explicit “IA et connecteurs en préparation” notice supersedes it.
- DeviceScreen and the gallery AssistantClip port the published visuels.js coordinates and playback to React; original artwork and fallback frames remain. No screenshots were used to reconstruct the interface.
- Below-the-fold chapter, source, story and footer enhancements still use the authored presentation JS and CSS modules of the published site, bundled from source. These are legacy DOM-based features, **not** fully migrated to React. The superseded landing-steps hero rewrite was removed so React owns the title and CTA. No compiled business, GDPR, account or marketing JS bundle is loaded. Payment, analytics, account, legal workflows, metadata parity and full service behavior are outside this isolated entry.
- source-evidence.json tracks hashes of pre-integration source inputs. asset-manifest.json tracks candidate source and public assets, plus the generated file hashes for this build only. Every listed public asset was verified byte-for-byte against the captured deployment and the generated copy.

## Offline QA

The smoke comparator check.mjs uses the repository's Playwright, a local Chromium executable and Python with Pillow for pixel counts. From this directory set REFERENCE_DIR to a local static capture of deployment 6e22ea24 and CHROMIUM to a headless-compatible executable, then run `node check.mjs`. It intercepts all HTTP requests locally, blocks service workers and reports differences rather than treating a difference as a pass. It uses reduced motion to make screenshots comparable.

At 1440×900 and 390×844, visible text, page link targets, section heights, sampled hero and navigation rectangles, menu screenshots and Escape focus-return behavior matched the captured application. No candidate page exceptions or external requests were observed. One outbound request initiated by the **reference** was blocked. The viewport screenshots with the cookie banner dismissed were **not identical**: differences were localized to the area of the device reflections (9,228 pixels on desktop, 11,964 mobile). Repeated reference captures were stable. The menu screenshots were byte-identical at both sizes. This is not a full-site or byte-for-byte production parity claim.

With JavaScript disabled, both widths show the prerendered headline, navigation, CTAs and original fallback device art without contacting any service or causing horizontal overflow. Client JavaScript positions and reveals the newer screen overlays, handles menus, and activates the presentation modules. Accordingly first paint alone is not the final interactive view. The build's SSR step may warn about the two Inter font paths while its public directory is disabled; the browser output contains both font files and resolves them locally.
