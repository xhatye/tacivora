# AI-only chat and hidden-sidebar regression

Published https://0fadcae7.tacivora.pages.dev and canonical site. Software `1daf558ed2`, navigation `602345f400`, API version55. Supersedes the previous Dust home release.

Two production defects were reproduced from the user's reports:

- Cabinet-wide messages without a matching published card skipped the model and returned a documentary search result, even for “Bonjour a quoi sert tu ?”.
- The desktop sidebar became invisible but retained its first grid row; the main canvas moved below the viewport. The persisted hide-sidebar preference made refresh look broken too.

Ordinary chat now always calls the existing authenticated `/chat/context` endpoint in conversation mode. Empty context is valid only for this mode, excluding edit/plan. The real model answers greetings and general assistance without requiring cards. Up to four eligible published cards provide scoped context when available, and the last three accessible AI exchanges provide followup history. No ordinary-chat `/questions` call or documentary fallback remains. Provider errors retain the draft and display the actual failure. Context edits and agent action proposals retain their existing rights, version checks and confirmation flow. Unpersisted attachments must first be added to a dossier for server-authorized AI access; they are not silently answered by local extraction.

The API still enforces account authentication, AI activation, quotas, per-dossier access/real-data authorization, document versions and post-generation revocation checks. The demo resolves only server-side fictional records. No provider/credentials or auth settings changed. The deployed bundle was compared to live version54: only the conversation changes were present; version55 was retrieved after deployment and matched the submitted source exactly.

The hidden desktop sidebar now leaves the layout entirely; main stays on row1, with the reopen control visible. Mobile overlay behavior is unchanged.

Verification: TypeScript passed; eight server tests cover empty-context AI, history, activation, quota, private context, editing and revocation. Browser tests at1440/390 cover exact reported question, followup payload, model failure without documentary substitution, menu hide/reopen/reload. Full home suite passed1440/768/390/320 light/dark. Client scan740 files/19 known variables clean. Production assets and demo checks recorded in `artifacts/agent-home-release/production-qa`.

Actual authenticated Brave verification: persisted hidden layout loads visibly; menu reopens; the real Gemma model replied to “Bonjour, à quoi sers-tu ?” with its Tacivora role and capabilities. Hide/reopen after the reply kept the composer in the viewport. A second live followup submission was rejected by automatic approval review because it might send cabinet context; no workaround or retry was used. Followup behavior was verified with mocked data instead. No dossier/task/document was created or modified by the real greeting.

Evidence: `artifacts/agent-home-release/conversation-qa/checks.json`, `dust-qa/checks.json`; live API v54 rollback files in `artifacts/chat-ai-fix/live-v54`. Build and retention use the existing isolated release scripts. The retained navigation CSS is at site root, not under assets.
