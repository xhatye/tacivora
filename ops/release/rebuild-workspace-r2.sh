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
git checkout 5b583d8c634b92d818b6b4782cedd936530b0107 -- src/ClientDossier.tsx src/WorkbenchHome.tsx src/client-dossier.css src/dashboard-model.ts src/workbench.css tests/dashboard.test.mjs
git checkout f5d4758a7b8ae7acbf229d0348fada3e45a8db60 -- src/VatPortfolioImport.tsx src/vat-portfolio.ts
node --input-type=module - <<'JS'
import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const path = 'src/types.ts';
const old = readFileSync(path, 'utf8');
const next = old.replace(/(export type Task=[^\n]*?ownerId:string;)/, "$1due?:string|null;");
const digest = createHash('sha1').update('blob ' + Buffer.byteLength(next) + '\0').update(next).digest('hex');
assert.equal(digest, 'fe80f41156913a7aa70820eb0781267f3d9e69d7', 'The Task type merge differs from the released source');
writeFileSync(path, next);
JS
npm ci --no-audit --no-fund
mkdir -p qa
cp -- "$recipe/build-workspace-r2.mjs" qa/build-namespaced.mjs
node qa/build-namespaced.mjs "$account" "$wrapper"
cmp -- "$recipe/workspace-r2.json" qa/static-manifest.json
echo "The workspace overlay matches the 21 deployed assets and shared wrapper."
