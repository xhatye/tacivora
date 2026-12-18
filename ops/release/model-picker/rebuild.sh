#!/usr/bin/env bash
# Local-only: rebuild model menu; never deploy.
set -euo pipefail
if [[ $# != 1 || -e "$1" ]]; then
  echo "Usage: $0 NEW_SCRATCH_DIRECTORY" >&2
  exit 2
fi
recipe=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
repo=$(cd -- "$recipe/../../.." && pwd)
frozen="$repo/cloudflare-published/6e22ea24/site"
bash "$recipe/../source-chat-stop/rebuild.sh" "$1"
cd -- "$1"
git apply --check "$recipe/workspace.patch"
git apply "$recipe/workspace.patch"
./node_modules/.bin/tsc --noEmit -p tsconfig.review.json
node --test tests/model-availability-r5.test.mjs tests/rollback-model-description.test.mjs tests/guided-handover.test.mjs tests/custom-conversation-handover.test.mjs tests/handover-document-evidence.test.mjs tests/handover-ontology-bridge.test.mjs tests/chat-file-excerpt.test.mjs tests/source-chat-draft.test.mjs tests/source-chat-read.test.mjs
sed 's/tacivora-workspace-20261217-source-chat-stop/tacivora-workspace-20261218-model-picker/' "$recipe/../source-chat-stop/build-workspace.mjs" > qa/build-namespaced.mjs
node qa/build-namespaced.mjs "$frozen/assets/AccountApp-rBnSrzHc-entry-075625c81d-offers-121aa42e18.js" "$frozen/_workspace/index.html"
cmp -- "$recipe/workspace-model-picker.json" qa/static-manifest.json
