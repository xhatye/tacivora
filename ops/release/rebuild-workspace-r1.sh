#!/usr/bin/env bash
# Reconstruct the immutable workspace overlay in a fresh directory. Never publishes.
set -euo pipefail
if [[ $# != 3 || -e "$1" ]]; then
  echo "Usage: $0 NEW_SCRATCH_DIR VERIFIED_ORIGINAL_ACCOUNT_JS VERIFIED_ORIGINAL_WORKSPACE_HTML" >&2
  exit 2
fi
if [[ $(node -v) != v24.24.0 ]]; then
  echo "This release is pinned to Node.js 24.24.0." >&2
  exit 2
fi
recipe=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
account=$(realpath -- "$2")
wrapper=$(realpath -- "$3")
export GIT_TERMINAL_PROMPT=0
git clone --quiet --no-checkout --filter=blob:none -- https://github.com/xhatye/tacivora.git "$1"
cd -- "$1"
git fetch --quiet --no-tags origin \
  refs/pull/27/head refs/pull/21/head refs/pull/22/head refs/pull/16/head refs/pull/17/head
git checkout --quiet --detach 3fbdf95fce45e59c2b922a9c5cdd19041fb5ccf3
git checkout a849e7dc7e69c098aabab1e5be6b544be0c573d1 -- src/OntologyPlan.tsx src/ontology-plan.css tests/ontology-approval.test.mjs
git checkout 9e37543e3ca20d7009b02af8d78efb1fd7f02f3a -- src/CampaignWorkspace.tsx src/VatHandover.tsx src/vat-prior-plan.ts tests/vat-prior-plan.test.mjs
npm ci --no-audit --no-fund
mkdir -p qa
cp -- "$recipe/build-workspace-r1.mjs" qa/build-namespaced.mjs
node qa/build-namespaced.mjs "$account" "$wrapper"
cmp -- "$recipe/workspace-r1.json" qa/static-manifest.json
echo "The workspace overlay matches the 21 deployed assets retained for compatibility."
