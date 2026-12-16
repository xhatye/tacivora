# Restored software before the Dust refactor

User explicitly requested rollback to before the Dust-inspired software reorganization, keeping only the neutral black/white backgrounds and the model menu shown in their screenshot.

Published https://4c2f6143.tacivora.pages.dev and canonical site. Software key `8a5492a60d`. Exact accepted baseline: `artifacts/guided-onboarding-release/site`, deployment8ec488ae/key075625c81d, before the 5 December agent-first software, plan cards, welcome and navigation changes.

Restored the original dashboard, topbar, sidebar destinations, original chat/connector layout, registration and five-step guided onboarding. All existing baseline public files are byte-identical. Only nine private HTML entrypoints load newly versioned modules and the retained-theme stylesheet. The underlying application bundle is the baseline with exactly three focused patches: neutral-theme class, isolated model component inserted in the old composer, and one-time UI preference migration back to the original dashboard with sidebar visible. No dossier, task, user, source or conversation record is deleted. Previous module URLs are retained.

The model menu uses actual configured models, the currently active Gemma4 row, admin AI settings and existing usage counters. It does not add provider/model tiers. Styling changes only neutral backgrounds and removes the grain/glyph decorations; original typography, controls, navigation, content and semantic colors are retained.

API restored from exact saved version54 source, now deployed as version56; retrieved source matches the rollback payload. This removes the later conversation-mode backend change as requested. Existing authentication, provider, quotas and access rules are retained.

## Active build

Use `node scripts/prepare-software-rollback.mjs`, then deploy `artifacts/software-rollback-release/site`. `artifacts/ACTIVE_SOFTWARE_RELEASE.json` identifies this approved release. Do not run `prepare-agent-home-release.mjs`, entry-navigation patches or a full Vite/public build: those would reintroduce the rejected refactor. The rejected source snapshot is archived under `artifacts/software-rollback-release/rejected-source`; the baseline compiled application is authoritative because this exported workspace has no matching historical Git checkout. Source backend conversation changes were reverted too.

## Checks

- TypeScript passed; client secret scan755 files/19 known variables clean.
- Original dashboard, topbar, neutral colors, no grain, model popup, sidebar hide/reopen and no page errors/overflow at1440/390, light/dark, locally and on the live site.
- Actual Clerk login/signup forms load at1440/390 without submitting credentials or creating accounts.
- Original compiled five-step guide regression passes1440/390, including parent routing, compact mic and denied-permission fallback.
- Six backend context, scope, revision and real-feature tests pass after source restoration.
- Actual Brave tab was signed out; verified public demo instead. It shows original dashboard and navigation, plus retained model popup. Did not sign in or send AI messages.

Evidence: `artifacts/software-rollback-release/{release.json,qa,auth-qa,published-versions.json}`. The new selector is isolated in `src/RollbackModelSelector.tsx`; retained background styles are in `src/rollback-neutral.css`.

Model-menu refinement: current deployment91ab59f3/key9e2c2f77e0. Standard trigger is borderless with the reference two-bar icon; menu has Standard at left, actual Gemma4 at right and a check. Only scoped selector code/CSS changed, API56 and restored software unchanged. Local/live1440/390 light/dark tests pass; client scan770 files clean. No unavailable models added.
