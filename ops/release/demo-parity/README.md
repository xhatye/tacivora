# Demo and connected workspace parity for the resumption brief

The same ranking card appears in the public demo, guided exercise, and
eligible connected VAT handovers. The public and guided modes have an
explicit **Simulation** label and use only already-visible fictional
data, with no ranking API request, storage, quota or mutation. Authenticated
fictional dossiers retain the real ranking if the existing cabinet permissions
and consent make it available; if not, they can use the simulation. An
authenticated real dossier can never use the simulated path. A rejected real
request does not fall back to a simulation. All modes revalidate actor,
cabinet, dossier, period and references.

No server, authorization policy, database, billing or integration changes.
Demo and cabinet data remain separate. The dossier additionally identifies
fictional datasets, and the older chat action is labeled distinctly.

## Verified rollout

Run `bash ops/release/demo-parity/rebuild-r4.sh NEW_SCRATCH_DIRECTORY` to
build the workspace from the pinned r3 source. To construct an upload, check
the full r3 baseline against the active project, run `check_overlay.py`
against that baseline, then generate every changed payload with
`prepare_transport.py`. Validate with `check_pages_transport.py` and
the provider content store, including the shared HTML wrapper, before
any deployment. Smoke the actual demo and authenticated workspace shell by
their HTTP routes on a preview alias before production. Existing files not
in the checked overlay, including headers and redirects, must not change.
