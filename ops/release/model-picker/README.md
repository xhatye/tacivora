# Workspace model menu and account budgets

This patch extends the source-chat-stop release. The chat has no settings or usage links.
Gemma 4 is the demo tier. GPT-5.6 Terra and Claude Opus 5.5 are the Standard and
Premium shortcuts. Only choices returned by the API and approved by the tenant
can route a request. Extra models apply to ordinary chat, attached excerpts and
read-only source answers. Conversation history is partitioned by selection.
The EU-only policy covers additional providers only. Gemma and dictation keep
their existing processor. Provider icons are from LobeHub (MIT, notice in patch).

Rebuild with the same Node and pinned inputs as source-chat-stop. The release script checks the previous manifest first. Only the namespace changes in the build recipe.

```sh
out="$(mktemp -d)/picker"
bash ops/release/model-picker/rebuild.sh "$out"
pin=ops/release/model-picker/workspace-model-picker.json
node tests/model-picker.browser.mjs "$out/qa" cloudflare-published/6e22ea24/site "$pin"
bash ops/release/run-source-chat-browser.sh "$out/qa" "$pin"
```

Run node --test tests/weekly-tokens.test.mjs separately at repository root.
Tests use fake credentials and no real customer data.

## Server configuration

Use the active Supabase opt-in profile, verify both SHA-256 files after compiling,
and deploy the server before publishing the verified complete Pages site.
Keep the existing base AI relay. The production accounts with active, unambiguous
subscriptions share 750,000 tokens per week (essentiel) or 1,500,000 (equipe,
groupe) across all members. Weeks start Monday 00:00 UTC. No overage billing.
Each inference including intermediate steps holds an input and output allowance
atomically. Provider counts replace this hold on success. A missing measurement,
timeout or failed response retains the conservative reservation until week end.
Public demo and non-subscription limits stay separate.

Set TACIVORA_CHAT_MODELS as private server JSON only for vetted providers.
Example shape with inert domains (do not deploy literally):

    {"OpenAI":{"policyUrl":"https://example.invalid/terms","version":"reviewed-1","plans":{"essentiel":{"gpt-5.6-terra":true,"gpt-5.6-luna":true},"equipe":{"gpt-5.6-terra":true},"groupe":{"gpt-5.6-terra":true}}}}

Anthropic uses the same structure for claude-sonnet-5-5 and claude-opus-5-5.
Private additionally needs an approved HTTPS endpoint for Qwen/Qwen3.5-35B-A3B
and deepseek-ai/DeepSeek-V3.2. Set verifiedRegion to EU only with evidence.
Use separate secrets TACIVORA_OPENAI_API_KEY, TACIVORA_ANTHROPIC_API_KEY and
TACIVORA_PRIVATE_API_KEY. A key, enabled model/plan, terms and an explicit
admin authorization in Settings > General are required. No key is in this repo.
Enable only after processor terms, hosting, prices and client agreements have
been checked. Changing terms or endpoint invalidates prior consent.
