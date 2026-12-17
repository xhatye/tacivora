#!/usr/bin/env bash
# Exact workspace QA, on a virtual origin with a mock model. No deployment.
set -euo pipefail
if [[ $# -lt 1 || $# -gt 2 || ! -d "$1" ]]; then
  echo "Usage: $0 REBUILT_WORKSPACE_QA_DIRECTORY [TRACKED_MANIFEST]" >&2
  exit 2
fi
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
qa=$(cd -- "$1" && pwd)
frozen="$root/cloudflare-published/6e22ea24/site"
pin="$root/${2:-ops/release/source-chat-readonly/workspace-source-chat-readonly.json}"
cmp -- "$pin" "$qa/static-manifest.json"
sha=$(node --input-type=module -e 'import {readFileSync} from "node:fs";const m=JSON.parse(readFileSync(process.argv[1],"utf8"));if(!/^[a-f0-9]{64}$/.test(m.previewShellSHA256))throw Error("Invalid reviewed wrapper hash");console.log(m.previewShellSHA256)' "$pin")
node "$root/tests/source-chat-read.browser.mjs" --workspace "$qa" --baseline "$frozen" --wrapper-sha "$sha" --width 390,1440 --ordinary
if [[ $# == 2 ]]; then
  node "$root/tests/source-chat-stop.browser.mjs" --workspace "$qa" --baseline "$frozen" --wrapper-sha "$sha" --width 320,390,1440 --ordinary
fi
