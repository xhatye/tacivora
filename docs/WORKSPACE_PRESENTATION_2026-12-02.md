# Home organization and in-graph extraction

## Scope

The greeting, HomeSearch composer, dictation and quick actions are preserved. Below them, the existing three actionable counts become a compact strip. The real work queue stays primary, with less decorative color and fewer separators. Recent dossiers and instructions share one accessible tabbed panel. Operations, calendar, insights, charts and card/source actions remain available through their existing destinations. No fake financial charts or new business records were added.

Actual reusable component: `@radix-ui/react-tabs` (pinned in package.json/lockfile), with its keyboard/focus behavior. The official shadcn dashboard was reviewed as a reference: https://github.com/shadcn-ui/ui/tree/main/apps/v4/registry/new-york-v4/blocks/dashboard-01 . Its full application/template was not installed or copied; Tacivora's CSS and business components remain. MIT notices for Radix are added to `public/THIRD_PARTY_WORKSPACE.txt`.

## Ontology

The dossier has a primary **Ontologie du dossier** tab immediately after **Vue d’ensemble**. The redundant Synthèse/Ontologie sub-navigation is removed; Vue d’ensemble directly shows the existing overview. The graph initially focuses on a document and its neighborhood instead of fitting every object into unreadably small labels. **Tout voir** restores the overall projection. Node text and the canvas are larger; toolbar padding keeps controls clear of nodes.

**Extraire par IA** is now a React Flow Panel control inside the graph. It switches the adjacent inspector into the existing extraction workflow; the separate below-graph accordion is removed from this screen. Selecting document checkboxes focuses the graph for a single document. Confirming a proposal saves through the same endpoint, closes the extraction panel, and focuses the new task and its actual evidence relationships. No model call happens on graph navigation or source selection alone. Reader accounts have no extraction control.

## Validation and release

- `npx tsc --noEmit`
- `node --test tests/relation-extraction.test.mjs tests/dossier-relations.test.mjs tests/agent-workflow.test.mjs tests/workspace-views.test.mjs`
- `node tests/relation-extraction.browser.mjs`: updated in-graph inspector, save/focus, quotas and reader exclusion; inference mocked at the HTTP boundary.
- `TACIVORA_RELATIONS_RELEASE=artifacts/workspace-presentation-release/site node tests/dossier-relations.browser.mjs`
- `TACIVORA_WORKSPACE_RELEASE=artifacts/workspace-presentation-release/site node tests/product-workspace.browser.mjs`: also verifies recent-item tab keyboard navigation and opening an existing consigne.

Browser runs cover desktop/mobile and light/dark. Visual inspection caught and corrected an inherited search-input width rule affecting extraction checkboxes. No backend deployment or schema changes.

Complete release: `artifacts/workspace-presentation-release/site`; built with existing workspace scripts from `artifacts/relation-extraction-release/site`. Public pages are preserved. QA screenshots/results remain under the existing product-workspace and relation-extraction QA folders.

Published deployment: https://f74aab05.tacivora.pages.dev (production domain https://www.tacivora.com). The complete baseline for subsequent releases is `artifacts/workspace-presentation-release/site`. Post-deployment public/workspace hashes match the prepared release, and canonical login, Google/email controls and protected JSON API response passed verification.

Navigation follow-up release: https://ff4a0b5d.tacivora.pages.dev. The current complete baseline is now `artifacts/dossier-tabs-release/site`. Type-check and all four existing graph browser configurations passed, including primary-tab order, absence of the Synthèse button, returning to the direct overview, source/card dialogs, tasks and reader visibility. QA screenshots: `artifacts/relations-qa`.
