# December 15 source reconciliation checkpoint

This directory contains editable source overlays and a local-only launcher. It does not change the default application entry points, Cloudflare settings, or deployment behavior. Do not deploy this checkpoint.

## Build in isolated copies

- Reconstruct the verified December 2 checkout using the parent recovery checkpoint, then use its read-only verifier. It matched 21 archived built assets across the reconstructed baseline.
- In a **fresh copy** of that source, apply the three numbered workspace patches in order. Then copy the contents of workspace/source into that checkout (commercial source and a browser test).
- Install the dependencies from that checkout's lockfile. Regenerate the server copies with node scripts/build-server.mjs and type-check with the local TypeScript compiler. For a local review build use the equivalent of workspace/build-offline.mjs from the checkout root; it disables live provider configuration and reads no env file.
- Build the landing entry separately, using the editable files in landing/ and the documented, hash-verified media inputs. See landing/RECOVERY.md. The proof covers editable component markup and local behavior, not an all-pixel match.
- For a local review package, assemble the two build outputs under preview/dist with the workspace HTML at _workspace.html. Preserve hashed asset paths and fail on conflicting same-name assets; do not change compiled JS. Serve only on loopback with preview/Preview.mjs. This launcher replaces live billing with fictional offers and does not connect to production services.

## Evidence and limits

Source-built Chromium checks passed for the homepage on desktop and mobile, case-study chapters, pricing, the demo, workspace settings and shell, and AI request/application and retry with synthetic fixtures. The isolated demo reproduced the archived production demo JavaScript exactly in the historical build layout; the newer normal Vite build splits PDF export into a lazy chunk. The restored landing still has minor device-reflection pixel differences. The default root build is not yet a unified December 15 build. Secondary routes, production backend provenance, live auth, AI, database, and payment parity are not claimed here. The previous six improvements are intentionally absent.
