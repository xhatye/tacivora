#!/usr/bin/env bash
# Local-only release: reproduce the exact reviewed workspace, without provider calls.
set -euo pipefail
if [[ $# != 1 || -e "$1" ]]; then
  echo "Usage: $0 NEW_SCRATCH_DIRECTORY" >&2
  exit 2
fi
recipe=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
repo=$(cd -- "$recipe/../../.." && pwd)
frozen="$repo/cloudflare-published/6e22ea24/site"
bash "$recipe/../model-preview/rebuild.sh" "$1"
cd -- "$1"
git apply --check "$recipe/workspace.patch" "$recipe/workspace-tests.patch"
git apply "$recipe/workspace.patch" "$recipe/workspace-tests.patch"
./node_modules/.bin/tsc --noEmit -p tsconfig.review.json
node --test tests/model-availability-r5.test.mjs tests/rollback-model-description.test.mjs
cp -- "$recipe/build-workspace.mjs" qa/build-namespaced.mjs
node qa/build-namespaced.mjs "$frozen/assets/AccountApp-rBnSrzHc-entry-075625c81d-offers-121aa42e18.js" "$frozen/_workspace/index.html"
cmp -- "$recipe/workspace-model-attribution.json" qa/static-manifest.json
