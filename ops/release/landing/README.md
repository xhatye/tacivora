# Capture the Atelier Lumière landing screens

The landing images are screenshots of Tacivora's actual public demo, not
mockups of the application. This script uses the approved local Pages tree
and a fresh, isolated browser profile per screenshot. It never signs in,
connects to a service, uses a customer account, or publishes anything.
Do not pass an authenticated workspace, an unreviewed archive, or customer data.

## Reproduce

From the repository root, install the locked dependencies and browser:

```sh
npm ci
npx --no-install playwright install chromium
```

Install FFmpeg with the `libwebp` encoder. After assembling and verifying the
Pages tree, pass the **reviewed** `previewShellSHA256` for that release, not a
hash computed blindly from unreviewed input:

```sh
node ops/release/landing/capture-atelier.mjs \
  --pages ./scratch/pages-reviewed \
  --output ./scratch/atelier-captures \
  --shell-sha256 "$REVIEWED_DEMO_SHELL_SHA256"
```

The output directory must be new, must have an existing parent, and may not
be inside the Pages tree. The script uses this repository's package-lock
version of Playwright. Set `--tool-root` only if a separate verified checkout
holds the same locked Node dependencies. It defaults to Playwright's pinned
Chromium; `PLAYWRIGHT_CHROMIUM_EXECUTABLE` may point to a compatible local
Chromium when required by the runner. Browser and FFmpeg versions are
recorded in `capture.json`, along with the shell and image SHA-256 values.
When comparing exact image bytes, keep the same browser, FFmpeg and font
environment; inspect the images again if those change.

## Output

* `ecran-atelier-dossier-20261217.webp` (1320 × 880): Atelier Lumière dossier.
* `ecran-atelier-mobile-20261217.webp` (390 × 817): same dossier on mobile.
* `ecran-atelier-tva-20261217.webp` (390 × 817): selected Atelier Lumière VAT handover.

The clock is fixed to 17 Dec 2026 in Paris, the profile is the fictional
Léa Martin and no network request outside the local static server is allowed.
No status bar is painted into the screenshots. The marketing CSS composes
them inside the existing device bezels, including the phone's former notch
area. Check the actual assembled landing at desktop and mobile widths
before inserting the reviewed image hashes into the release manifest.
