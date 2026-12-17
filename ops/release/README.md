# Reconcile GitHub with the live Tacivora release

This directory records the **live** comparison target. Adding it does not
change production and does not start automatic deployment.

## Pages

The exact public asset inventory is in `pages-baseline.json`. The two
control files must also match: the ordinary asset list does not include them.
The Pages target is the existing Direct Upload project; do not create or link
a replacement project for the production domain.

From the repository root, using Python 3:

```sh
python -m pip install blake3==1.0.8
python -m unittest discover -s ops/release
python ops/release/check_pages.py /path/to/rebuilt/pages ops/release/pages-baseline.json
```

The initial transition requires a complete match. Missing or extra paths,
different bytes, and changed redirects or headers fail the check. Check the
served redirects and response headers separately after publishing. Subsequent
intended changes need a reviewed expected manifest and an explicit diff from
the last successful release; they must not silently overwrite this baseline.

## API

The active production API is Supabase Edge Function `tacivora-api`, v78.
Expected SHA-256 of the independently rebuilt deployment inputs:

| File | SHA-256 |
| --- | --- |
| `app.mjs` | `db3e96b60fe4789d5fd4fc2f8cbaff75da7fbb61a5240ac9205f6ada881703d7` |
| `index.ts` | `f0f48f882b7885410f1f43f9579d83b13480fe78e68931719423a42b93830099` |
| `deno.json` | `18c48866d25e5aac101e54f3784498cce3a42ca7cb99a93edb4e9432703b9b05` |

Keep the reviewed callback authentication config unchanged. Validate the
server and the workspace together with synthetic data and a disposable database;
no production writes. Keep the compatible v76 reader release available for
disabling new writes without invalidating existing receipts. Rolling back
Pages does not roll back the API or restore database rows. Do not roll back to
the pre-receipt-compatible server after these features have written records.

## Automation gate

Do not enable automatic production publishing until the repository builds the
complete interface and API independently of the local restoration folders.
Use the existing Direct Upload project with
[Cloudflare's continuous integration method](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).
Separate unprivileged pull request checks from the protected production job.
Publish the exact verified artifact rather than building again after credentials
become available. Keep all credentials in provider or protected deployment
environment settings, never in this public repository. Deploy the compatible
API before the interface when an interface change depends on a new API contract.

## Current reproducibility boundary

A fresh checkout of this PR rebuilt all three v78 inputs, and the 11 focused
VAT and ontology regression tests passed. The r1 and r2 workspace bundles
also rebuild from pinned GitHub revisions and locked npm dependencies with
Node 24.24.0. Run either `rebuild-workspace-r1.sh` or
`rebuild-workspace-r2.sh` with a new scratch directory and two files from the
verified archived Pages base: the original public
`assets/AccountApp-rBnSrzHc-entry-075625c81d-offers-121aa42e18.js` and
`_workspace.html`. The scripts verify those inputs before using them. They do
not deploy.

The full Pages release can be assembled reproducibly using the verified private
885-asset archive from the original deployment. This is a historical release
artifact, not a copy of its editable source. Keep it out of the public
repository and do not replace it with HTTP scraping: deployed rewrites hide
some physical files and the Pages control files are not served.

```sh
python ops/release/assemble_pages.py \
  --original /approved/verified-original-pages \
  --r1 /scratch/r1/qa/assets-only \
  --r2 /scratch/r2/qa/assets-only \
  --landing-script ops/release/landing-tour.release.js \
  --r2-shell /scratch/r2/qa/preview-diff/workspace-only.html \
  --output /scratch/new-verified-pages
```

The first fully automatic release remains blocked: either recover the residual
legacy pricing and public content from editable source, or explicitly adopt a
protected artifact store for the pinned historical input. A production deploy
job also needs separately scoped credentials configured in the protected
environment. Until then the workflow only verifies, and the live site stays
on the current direct upload.
