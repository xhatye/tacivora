# Editable production reconciliation

**Review-only. Not a deployment branch or a production-equivalence claim.**

Published reference: Cloudflare Pages deployment `6e22ea24`. Observed correct blue landing, pricing, and original “Bonjour, Léa” demo. They were assembled from a preserved release, not rebuilt from GitHub recovery.

This checkpoint saves the editable Dec 2 dashboard inputs that reproduce all 21 historical assets and the recovered historical hero/reference components. The Nov 30 input commit is `19012cecf29c601cc7b4855abd2d27cb1649eaa5`. The unmodified dashboard lockfile is identical to the branch root package-lock.json and kept at root rather than duplicated. Historical source and the actual live Dec 15 application are different gates.

## Reconciliation gate

1. Reproduce the Dec 2 workspace from editable source with the original lockfile. Compare all 21 hashes in PROOF.json. No production secrets belong in Git.
2. Port later landing, workspace, AI model/ontology, billing and route changes into editable source/static source assets. Release delivery must not patch generated bundles after build.
3. Run offline workflow tests, isolated database integration, and desktop/mobile Chromium against the pinned published reference. Verify pricing/checkout behavior only with mocks or separately authorized test providers. Deployed Supabase Edge revision and database state require independent provenance; this branch is not runtime proof.
4. Provide a locally served interactive preview before any production action. No merge or deploy without explicit approval.

Old testing branch and six fixes remain separate. This checkpoint does not replace active application files. Audit fixes belong in separate commits after the parity baseline is verified.
