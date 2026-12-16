# Workspace upgrade — 2 December 2026

## Scope and implementation

The software workspace replaces existing screens without adding duplicate navigation. Public marketing pages are preserved from the product-suite release.

| Reference | Delivered behavior | Implementation |
| --- | --- | --- |
| Twenty | Dossier table/grid, sortable columns, owner/status/work filters, configurable columns, named personal views | `src/DossierViews.tsx`, `src/workspace-views.ts` |
| Docmost | Dossier/topic navigation, inline rich-text reader, source documents, author/version/validation metadata, personal favorites | `src/KnowledgeWorkspace.tsx`; existing `CardRichContent` and card review/editor dialogs |
| Midday | Compact dashboard counts, actionable work queue, recent dossiers and consignes, existing calendar/operations/insights preserved | `src/WorkbenchHome.tsx` |

These are independently implemented product patterns, not installations or forks of the three products. No proprietary assets or commercially licensed Midday source were copied. Actual reusable primitives are MIT TanStack React Table 8.21.3 and the existing MIT Tiptap editor. No new paid service or API is required. MIT notices: `public/THIRD_PARTY_WORKSPACE.txt`.

## State and access

Existing server authorization, mutations and source/card dialogs remain authoritative. No API, schema or backend deployment is introduced. Reader accounts see only published, non-invalidated knowledge in their accessible dossiers. No fictitious history or collaborative editing is advertised.

Views and favorites are personal **device-local preferences**, scoped by tenant ID, user ID and role. They store filter configuration or record IDs, not copied document contents. They do not sync across devices. Maximum 12 saved views and 200 favorites; malformed storage is ignored and storage failures are displayed. Deleting a view never deletes dossiers.

## Validation and release

- `npx tsc --noEmit`
- `node --test tests/workspace-views.test.mjs tests/hosted-api.test.mjs`
- `node tests/product-workspace.browser.mjs`

Browser coverage: 1440/390 px, light/dark, saved-view persistence, filters, columns, grid/list, dossier navigation, inline reader, existing card/source dialogs, favorites, reader permissions and persona isolation; page overflow and JavaScript errors checked. Evidence: `artifacts/product-workspace-qa`.

Build with `TACIVORA_BUILD_DIR=artifacts/product-workspace-build` and `node scripts/build-workspace.mjs`. Prepare with `scripts/prepare-workspace-release.mjs`, setting baseline `artifacts/product-suite-release/site`, build `artifacts/product-workspace-build`, output `artifacts/product-workspace-release/site`. Copy the public third-party notice into the prepared site. The preparer verifies that only the nine software/account shells differ among baseline files; immutable assets are added. Do not replace the patched public marketing baseline with a full React marketing build.

The table uses stable memoized sorting/visibility state and disables pagination auto-reset because it displays unpaginated dossiers. Preserve this to avoid a render loop on sorted rows.

Published Cloudflare Pages deployment: https://92b3114c.tacivora.pages.dev (production domain: https://www.tacivora.com). The current complete release baseline is `artifacts/product-workspace-release/site`. Live hashes of the seven public files and two workspace routes match this release; the public baseline was also checked before publication. No backend service was deployed.

All four browser configurations also passed against the production domain after deployment; `artifacts/product-workspace-qa/browser.json` records the live origin and results, with no page JavaScript errors observed.
