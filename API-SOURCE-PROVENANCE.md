# Tacivora API: source provenance and release boundary

**Status: partial source match, not production parity.** The recovered Git source is usable for development and for reviewing proved modules. It must not be labelled an exact rebuild of the live API or used to overwrite it. This record concerns the backend only, not the Cloudflare Pages landing or demo release.

## Verified evidence

The December 14 production API function (v75) was compared with a normal, deterministic build of recovered editable source at `0fe2c6c`. The retained December 15 reference copy independently matches the deployed API bundle. These are SHA-256 digests of the generated **app.mjs member**, not of a containing archive:

| Build | Bytes | SHA-256 |
| --- | ---: | --- |
| Live v75, also matched by the retained release artifact | 416,292 | `c873130d644ffecf2103950adede8b67a672be4e96d0bbe12bf95f24ff9899f0` |
| Normal build from recovered editable Git source | 429,790 | `17e570202ea848d3a20496a01210ae76ccd71dbcf700e1a3f6a62a9f84a835e7` |

The generated entry wrapper and dependency map match exactly. The application bundle differs even after normalizing line endings. The December recovery checkout and its backup contain the same allowlisted authored API files as recovered Git, after normalizing line endings where necessary; keeping either copy does not supply the missing source. The archived sequence shows older application builds followed by targeted release overlays. An archive that matches those overlays is still not a source checkout.

### Scope of the editable match

| Editable source area | What comparison proves |
| --- | --- |
| `src/handover-logic.ts` | Generated handover-logic section matches exactly. |
| `src/handover-service.ts` | Generated handover-service body matches once one esbuild-local binding is normalized. This is a comparison-only normalization, not a source edit. |
| `server/handover-routes.mjs` | The handover route body matches; this comparison excludes the unrelated commercial overlay appended next to it in the live bundle. |
| `server/feature-access.mjs`, `shared/real-features-policy.json`, `shared/workers-ai-models.mjs` | Recovered-build labelled sections match. This shows source attribution, not live policy settings or full application security. |
| Ontology, AI routing and provider | Historical compiled API62/63 sections establish continuity into v75 for the shared ontology, ontology routes, AI routes and usage. Comparison also identified matching provider/model helpers in authored code. The complete recovered AI modules do **not** match: historical v75 uses the configured server model and demo-specific planning behavior, while the later recovered source includes selectable-model/consent and other prompt changes. |
| Cloud app and commercial overlays | Authored code contains some matching intent, but final integration, route composition and wrappers are not proved equivalent. The matching entry wrapper and dependency map do not close this gap. |

## Next safe step

Obtain the original API62-era **editable checkout**, or the complete, reviewed December authored diffs against it, including the later overlays. Preserve original inputs privately. Apply only reviewed changes to source files, regenerate derived code with the normal build, and use a separate nonproduction environment to verify that unrelated behavior is preserved. Only then review a backend change for release.

Until that source evidence exists, keep production v75 unchanged and keep independent improvements in review. Source-alignment work on other app surfaces can proceed without claiming backend equivalence. Do not add production bundles, raw source maps, private build logs, credentials, local filesystem notes or hosting settings to GitHub. No new test or live request was performed in preparing this record.
