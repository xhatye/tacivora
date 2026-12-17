#!/usr/bin/env bash
# Verify r2 first, layer only the reviewed brief source, and build r3 locally.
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
bash "$recipe/../rebuild-workspace-r2.sh" "$1" "$account" "$wrapper"
cd -- "$1"
git apply --check "$recipe/workspace.patch"
git apply "$recipe/workspace.patch"
node --test tests/reprise-brief-model.test.mjs
cp -- "$recipe/build-workspace-r3.mjs" qa/build-namespaced.mjs
node qa/build-namespaced.mjs "$account" "$wrapper"
cmp -- "$recipe/workspace-r3.json" qa/static-manifest.json
