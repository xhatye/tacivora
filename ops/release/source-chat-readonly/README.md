# Read-only questions on a dossier document

The document shortcut opens a read-only Chat draft bound to the exact current source. It uses the existing documentary endpoint when the user explicitly sends. It cannot propose changes, mix unapproved context, or switch to action Chat on failure. Ordinary Chat remains unchanged.

Frontend only. Rebuild from the previously pinned workspace, apply the reviewed patch and compare the manifest. Deploy only the namespaced workspace plus the three existing entry wrappers after parity and a preview check. Use fictional data for smoke tests.

GitHub's release verification also runs the document workflow in headless Chromium using a fictional fixture and mocked model replies. The browser test checks the attached document ID/version, the read-only response, and the unchanged ordinary Chat behavior. It never uses an external account or model. To replay it after the pinned rebuild, install the lockfile Playwright Chromium with `./node_modules/.bin/playwright install --only-shell chromium`, then run `bash ops/release/run-source-chat-browser.sh REBUILT_WORKSPACE/qa`.
