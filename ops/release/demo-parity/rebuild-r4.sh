#!/usr/bin/env bash
# No network credentials and no publication. Use a new scratch build directory.
set -euo pipefail
if [[ $# != 1 || -e "$1" ]]; then
  echo "Usage: $0 NEW_SCRATCH_DIRECTORY" >&2
  exit 2
fi
recipe=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
repo=$(cd -- "$recipe/../../.." && pwd)
frozen="$repo/cloudflare-published/6e22ea24/site"
account="$frozen/assets/AccountApp-rBnSrzHc-entry-075625c81d-offers-121aa42e18.js"
wrapper="$frozen/_workspace/index.html"
bash "$recipe/../brief/rebuild-r3.sh" "$1"
cd -- "$1"
git apply --check "$recipe/workspace.patch"
git apply "$recipe/workspace.patch"
node --test tests/reprise-brief-model.test.mjs tests/reprise-brief-ai-model.test.mjs
cp -- "$recipe/build-workspace-r4.mjs" qa/build-namespaced.mjs
node qa/build-namespaced.mjs "$account" "$wrapper"
cmp -- "$recipe/workspace-r4.json" qa/static-manifest.json
