# Workspace model menu

This change updates only RollbackModelSelector and its stylesheet on top of source-chat-stop. The existing model descriptor remains the authority for the configured model and the hosted demo guard. Standard shows Gemma 4 when confirmed by that descriptor. Other tiers and provider entries are locked previews. Expanding or selecting a preview must never post a request, change permissions, or persist a preference. Usage remains in settings.

Rebuild with the same Node and pinned inputs as source-chat-stop. The release script checks the previous manifest first. Only the namespace changes in the build recipe.

```sh
out="$(mktemp -d)/picker"
bash ops/release/model-picker/rebuild.sh "$out"
pin=ops/release/model-picker/workspace-model-picker.json
node tests/model-picker.browser.mjs "$out/qa" cloudflare-published/6e22ea24/site "$pin"
bash ops/release/run-source-chat-browser.sh "$out/qa" "$pin"
```

The Chromium tests intercept requests and use the fictional demo. No deployment, server, pricing, quota, account or provider change is included.
