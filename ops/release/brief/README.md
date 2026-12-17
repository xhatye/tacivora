# Brief de reprise

The dossier now has a read-only brief backed by the already authorized state.
An explicitly selected VAT handover has its own prioritized actions,
blockers, evidence labels and recorded recent changes. Do not mix periods or
infer an assignee from a matching name. Evidence navigation is limited to
existing permission-filtered tabs; no document body is fetched on render.

Optional ranking is a separate, explicit action only for eligible users and
an exact open handover. The server checks authorization and the cabinet's
existing data/AI policy before and after inference. It transmits only
predefined categories and relative urgency bands, not names, text, documents,
keys, record identifiers or links. Only existing AI usage counters are
updated. If ranking is unavailable or stale, the deterministic brief remains.

The published workspace is composed from pinned r2 code and this patch:
`bash ops/release/brief/rebuild-r3.sh NEW_SCRATCH_DIRECTORY`. The Edge
function has two verifiable build profiles. `off` is the default.
`TACIVORA_RESUMPTION_AI_PROFILE=opt-in npm run build:supabase` enables
the explicit action without bypassing existing permissions or consent.
`off.sha256` and `opt-in.sha256` pin both artifacts.

Clerk, Stripe, database schema, routing and account shells are unchanged.
Direct Pages publication preserves all baseline paths, appends the checked r3
assets, and changes only the three workspace wrappers. Preserve the previous
Pages and Edge versions as separate rollback targets; restore neither customer
data nor billing. Never commit generated Edge or Pages packages.
