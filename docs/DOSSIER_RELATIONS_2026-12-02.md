# Dossier relationships — 2 December 2026

## Choice and duplication check

Actual reusable libraries: `@xyflow/react` 12.12.1 (React Flow renderer, pan/zoom, controls, nodes/edges) and `@dagrejs/dagre` 1.1.8 (automatic layout), MIT. Notices are in `public/THIRD_PARTY_WORKSPACE.txt`. Both are dynamically loaded only when opening Relations.

Existing dossier, source, card, task and point records already describe the business objects. Cards have `sourceIds`; tasks have versioned evidence. Source replacement already invalidates linked cards in the existing source workflow. The new view projects these records; it creates no second database, inference engine, API or mutable copies. It reuses `shared/task-evidence.mjs` to exclude stale or unvalidated task references. No dependency is inferred from titles or similar text.

Integration: Dossier → Vue d’ensemble → Synthèse / Relations. No extra sidebar item or dossier tab. Selecting a source/card opens the existing source/card dialog; tasks open existing steps; points return to the existing overview. The search/object list also supports navigation without manipulating the canvas.

## Boundaries

- This is a typed relationship projection and inspector, not an installed Palantir/Graphiti backend or automatic ontology extraction.
- Objects are limited to the accessible dossier and its tenant. Deleted sources and archived cards are excluded. Readers additionally exclude draft and invalidated knowledge. Server authorization remains authoritative.
- Source-to-card links represent recorded citations. Task evidence links require the recorded current version and valid published card references. Dossier containment is distinct from documentary evidence.
- Downstream links identify references to examine, not proof that all descendants are invalid. Actual invalidation stays in the existing backend.
- The initial view is limited to 60 objects, with explicit load-more. Search covers all objects; selecting a match brings it into the graph. Selecting an object focuses its ancestors and downstream links. No layout or graph data is persisted.
- No document contents are sent to a new service and no AI/model costs are introduced.

Docling, pgvector and Graphiti were not installed: the current importer, references and invalidation already cover substantial adjacent behavior. Those engines require separate extraction/retrieval benchmarks and backend/runtime work; adding them blindly would not establish an improvement.

## Files and checks

- `src/dossier-relations.ts`: typed objects, explicit links, scope and downstream traversal.
- `src/DossierRelations.tsx`, `src/dossier-relations.css`: library integration and inspector.
- `src/ClientDossier.tsx`, `src/client-dossier.css`: existing overview view switch.
- `tests/dossier-relations.test.mjs`: scope, deleted objects, reader visibility, stale evidence and cycle-safe traversal.
- `tests/dossier-relations.browser.mjs`: desktop/mobile and light/dark, existing dialogs, search, task navigation and reader view.

Commands: `npx tsc --noEmit`; `node --test tests/dossier-relations.test.mjs tests/workspace-views.test.mjs tests/hosted-api.test.mjs`; `node tests/dossier-relations.browser.mjs`.

Release: workspace build `artifacts/relations-build`; baseline `artifacts/product-workspace-release/site`; prepared output `artifacts/relations-release/site`, using existing workspace build/preparation scripts. Preserve public marketing files and include the updated third-party notice. No backend deployment or schema migration is required.

Published deployment: https://b668e051.tacivora.pages.dev, served at https://www.tacivora.com. The complete baseline for subsequent workspace releases is now `artifacts/relations-release/site`. Local type-check, eight targeted tests and all four browser configurations passed before deployment. Evidence: `artifacts/relations-qa`.

Post-deployment: public/workspace hashes match the prepared release. All four relationship browser configurations also passed against production (source/card dialogs, search, task navigation, existing tab count and reader view), without observed page JavaScript errors.
