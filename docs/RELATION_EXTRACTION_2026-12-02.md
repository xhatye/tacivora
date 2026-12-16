# AI extraction from dossier documents

Entry: Dossier → Vue d’ensemble → Relations → Extraire des actions et leurs liens par IA. The compact panel is closed until requested. A manager/admin selects 1–4 documents, triggers one model request, reviews proposed actions with exact passages, chooses an owner/existing passation, and confirms saving. New task objects and evidence edges then appear in the existing graph automatically.

## Reuse and scope

This adds no extraction backend or second graph store. It reuses the already-deployed AI planner (`server/agent-planner.mjs`), current `/api/chat/context` or public demo context route, provider/model configuration, context limits, quotas, authorization, `AgentPlanCard`, and the existing `/clients/:id/agent-actions` persistence/idempotency logic. No Supabase deployment, schema migration, new provider or subscription is required.

Current extraction scope is **actions and their documentary references**. It does not claim free-form person/company extraction or autonomous background scanning. Consigne generation already exists separately; this feature does not duplicate it. No task is saved until reviewed. Proposals are not persisted across navigation away from the dossier.

The public demo sends only persona and original source IDs/versions; uploaded/edited documents are excluded from that demo inference path. In authenticated cabinets the existing real-data AI permissions apply. Readers have no extraction control. Quota/provider errors remain explicit; there is no documentary fallback labelled as AI.

`src/relation-extraction.ts` rejects non-AI results and foreign/stale references, removes repeated normalized titles within proposals and against existing tasks, and checks current versions before saving. This is exact normalized-title deduplication, not semantic equivalence detection. The existing backend rechecks access, versions and literal source passages when saving. Selecting an existing passation is the default when available.

## Files and validation

- `src/RelationExtraction.tsx`: compact selector, model request, source/version checks, shared preview/save component.
- `src/relation-extraction.ts`: selection and validation helpers.
- `src/AgentPlanCard.tsx`: optional follow-up label; existing chat behavior remains the default.
- `tests/relation-extraction.test.mjs`: scope, references, duplicate titles and stale documents.
- `tests/relation-extraction.browser.mjs`: four desktop/mobile/theme combinations; HTTP inference fixtures, actual demo save, graph evidence link, quota failure and reader exclusion.
- `tests/relation-extraction.live.mjs`: explicit one-call smoke using original public fictional data, verifying actual model output and literal passages. It passed with two source-backed proposals. It consumes existing public AI quota; do not run on every test invocation.

Type-check and 16 targeted tests passed (including existing agent execution/access/idempotency checks). Browser evidence: `artifacts/relation-extraction-qa`. Release baseline: `artifacts/relations-release/site`; build: `artifacts/relation-extraction-build`; prepared release: `artifacts/relation-extraction-release/site`. Public marketing and backend services are preserved.

Published release: https://5e390276.tacivora.pages.dev, served at https://www.tacivora.com. Subsequent releases should use `artifacts/relation-extraction-release/site` as their complete baseline. Live hashes match the prepared public/workspace files. All four extraction UI browser configurations passed against production (inference mocked at HTTP boundary for deterministic interaction tests; separate real model smoke passed as described above).
