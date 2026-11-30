# Pilot acquisition and review — 6 November 2026

Published release: `dpl_AKNWzKJ3QFkF65Lo5XQS6FJ7RAYx` (READY), promoted to https://www.tacivora.com.

## Delivered

- `/pilote`: proposed 14-day team trial, one handover and up to three fictional dossiers, explicit participants and review criteria.
- Qualification form prepares a visible mailto draft addressed to the public contact. No automatic message, form submission, external chat service or persistent lead storage.
- Homepage offer, pricing cards, contact, menu, footer and public guide link to the preparation page. Prices remain 149/299 EUR HT monthly.
- Administrator-only Settings → Bilan d’essai: saves scope, dates, measured before/after/preparation minutes, answers, verified sources and continuation decision.
- `/api/pilot/review` GET/PUT uses existing authenticated tenant transactions, administrator role checks, strict allowlisted payload validation and optimistic version checks. Existing private records, backups, cabinet export and cabinet erasure cover the review; no schema migration or broader database grant.
- `FIRST_CUSTOMERS.md`: narrow ICP hypothesis, discovery questions, outreach draft, trial plan, measurement procedure and three-cabinet pipeline template. No outreach sent.

## Verification

- Full local suite: 91 passed, 4 environment-dependent tests skipped, 0 failures.
- Shared PostgreSQL suite, explicitly authorized temporary QA cabinets: 23 passed, 0 skipped, 0 failures. Includes review persistence, cross-cabinet isolation, role denial, version conflict, backup/export and cleanup checks. Test fixtures removed by suite cleanup.
- Client secret scan: 50 files, 16 secret-variable values checked, none in client assets.
- Production build and staged health checks passed; build READY before promotion.
- Live `/api/health` 200, shared storage/Clerk, `realDataAllowed:false`; anonymous `/api/pilot/review` 401; `/pilote`, `/tarifs`, `/contact` 200.
- Browser verified live page, draft generation and correct public recipient without sending. Desktop and 390px mobile views visually inspected; no horizontal overflow (375px content area with 390px viewport).
- Review UI input/calculation/save flow visually exercised through an isolated local fictional fixture in `tests/pilot-preview.html`; negative net time and missing measures tested. This fixture does not connect to the shared database and is excluded from deployment.
- Screenshots: `capture/pilot/live-desktop.png`, `capture/pilot/live-mobile.png`.

## Limits

The new review was not visually exercised inside a signed-in production Clerk session. Its real persistence and authorization were tested by the isolated shared-database API suite; its UI was tested separately in the local fixture. Metrics are manually recorded observations, not automatic telemetry or proven customer gains. The proposal does not enforce a 14-day expiry or change subscription billing.

Real dossiers and live charges remain closed. Operator identity, contractual/data-processing readiness, live Stripe onboarding/tax settings and actual commercial quota enforcement remain launch prerequisites. No blanket GDPR compliance claim, case study, customer count or revenue guarantee was added.
