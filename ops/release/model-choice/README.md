# Draft: require verified model choices and a fail-closed synthetic pilot

The current Cloudflare relay and production API continue to use the configured
Gemma 4 path. There is no billing change, new provider call, model grant, route,
secret, schema migration, API flag, or autonomous entitlement in this draft.
The production dashboard must show existing settings and usage, not the
experimental alternatives. The only implemented projection is
`synthetic-read-only-chat-v1`; its UI requires a matching authenticated,
enabled, fictional, single-dossier server projection and choices clear when
that projection is missing or stale. No provider wire IDs are accepted.

## Review files

- `server/ai-tier-catalog.mjs`: unchanged PR 31 policy and meter helpers
  from source commit `791a238d51e8d684860ac8cd81182a2407957984`.
- `server/chat-model-selection.mjs`, `tests/chat-model-selection.test.mjs`:
  server-only synthetic projection and authorization, exact scope/revision
  checks, atomic reservation contract, settlement and after-call recheck.
  The only adapter in tests is a local stub, and no existing route imports it.
- `ops/release/model-choice/workspace.patch`: apply to the reconstructed
  pinned R8 workspace (not the older main checkout); includes
  `src/chat-model-choice.ts`, the selector hunk and focused browser-side unit
  tests. Compile with `tsc --noEmit -p tsconfig.review.json`.
- Optional isolated browser fixture:
  `r9-model-picker-fixture.html`, `r9-model-picker-fixture.tsx`,
  `r9-model-picker.browser.mjs`. These files belong in private QA or test
  fixtures, never the deployed manifest. The loopback server first projects
  actual test entitlements, then passes the selected tier and scope to the
  same server authorization helper and a fake adapter.

## Before any real activation

1. Verify account and relay access and structured French outputs for each exact
   adapter using fictional examples. A catalog entry is not an entitlement.
   Document the approved processor, legal/privacy review (including appropriate
   DPA), allowed datasets, region and retention. Record explicit versioned
   cabinet opt-in; its policy must still match at the time of each request.
2. Provide a trusted per-cabinet entitlement mapping and confirm any platform
   plan or payment changes separately. Do not equate provider rate with
   a customer price or promise that provider traffic is free.
3. Implement an atomic, idempotent quota reservation in the actual datastore,
   including existing request quotas and per-cabinet/account/model budget
   windows. Confirm acceptable maximum input/output bounds and authenticated
   billable counters, including reasoning tokens if applicable. Retain the
   reservation whenever usage cannot be confirmed.
4. Wire an audited read-only request path that never broadens dossier access,
   transmits real files without consent, or grants ontology mutations; recheck
   current revocation before exposing any response. Publish a live selectable
   option only after the actual route and this accounting have been verified.

Dovetail's [published Fast/Deep Research selector](https://dovetail.com/changelog/deep-research-mode-in-chat/)
is evidence for the interaction pattern, not for model routing.
Cloudflare [official pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
and [model catalog](https://developers.cloudflare.com/workers-ai/models/) are
research references, not proof this particular project can access another model.
Its [data usage terms](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
distinguish content handling from operational metadata; do not make a blanket
zero-retention or data-residency promise.
