# AI model tiers: local design, not enabled

The wire name in the current Cloudflare relay is
`@cf/google/gemma-4-26b-a4b-it` (Gemma 4 de Google), not “GMA-4”.
That relay rejects every other text-model ID. The current user-facing limits
are request counters, not token balances. Do not mark the optional choices
available or change published offers merely because the model IDs exist.

| Proposed tier | Research reference | Provider list rate, input/output per million text tokens |
| --- | --- | --- |
| Starter | [Gemma 4 26B A4B](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) | $0.10 / $0.30 |
| Standard, candidate only | [GPT-OSS 20B](https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/) | $0.20 / $0.30 |
| Premium, candidate only | [GPT-OSS 120B](https://developers.cloudflare.com/workers-ai/models/gpt-oss-120b/) | $0.35 / $0.75 |

Provider prices checked December 17, 2026. These are comparison prices, not
customer charges or a promise of availability, quality, entitlement, or price.
Cloudflare [prices](https://developers.cloudflare.com/workers-ai/platform/pricing/)
list a shared 10,000-Neuron daily allocation, and explicitly
[list Gemma 4 as remaining on the Free plan](https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/).
The account's actual remaining provider allowance was not checked. A free
Tacivora tier is a product choice and never means unmetered provider usage.

Commercial plans remain Cabinet (`essentiel`) and Équipe (`equipe`).
No new mapping is assumed. The proposed server guard only resolves extra
model IDs once an operator-approved mapping, an exact available provider
adapter revision, an active cabinet receipt for that revision, and proven
metering are configured. Cabinet admins opt in; all existing roles may
select an eligible model for already-authorized **read-only chat**.
Change of model must not expand the selected dossier, bypass AI or real-data
consent, or grant permission to apply ontology actions. Demo simulation and
legacy flows should remain untouched.

## Before wiring

1. Verify model availability, structured French answer quality with fictional
   fixtures, audited terms/data scope, and actual billable units for the relay.
2. Keep the existing request quota. In a trusted database transaction,
   deduplicate a server-generated run ID and atomically reserve a verified
   worst-case cost across daily/monthly tenant and account limits and the
   model's allocation. Use a provable provider token bound, not a browser-side
   estimate or characters divided by four. Unknown units block new optional
   tiers rather than reporting zero use. Voice is metered separately.
3. Settle once per run using authenticated provider billing counters. Keep
   the reservation if counters are absent, retries are uncertain, or billed
   units are incompatible. Record scoped model/time/count/cost metadata, not
   prompt text, attachments, or payment identifiers.
4. Recheck role, dossier, selected model policy, and receipt after the model
   returns and before displaying or persisting output. Loss of access should
   remove the result, not undo the provider spend. Unknown or revoked options
   fail clearly; do not silently reroute them to other providers.
5. Present only server-returned enabled options and only verified usage.
   Until the backend is wired, show current request counters rather than
   fabricated token totals.

Local-only: `node --test tests/ai-tier-catalog.test.mjs`.
