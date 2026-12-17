# Pricing source for the live Pages baseline

From the repository root, using the existing lockfile and Node 24.24.0:

```sh
node --test ops/release/pricing/pricing.test.mjs
node ops/release/pricing/build.mjs /path/to/new-directory
```

The destination must not exist. The build returns only the three active pricing
files. It uses no network, archive, environment variables or historical scripts.
The module also exports `buildPricing()`, which returns a filename-to-UTF-8
string object. Verify the complete composed site against the release manifest
before promotion. This is not a stand-alone website or a deployment command.

## Provenance

- Recovered source: `AuditPricingOffers.tsx` (original SHA-256 `e57f51c32de9247b1be8f6e164a524e3096ee813f388c8d7b2ba17c078778164`),
  `AuditPricingComparison.tsx`, `commercial-offers.ts` (original SHA-256
  `86be666b9bbd8e7d5189c8d4ad19589d81fd2e41d13d5a10197cf4ce1c40d993`)
  and `audit-pricing.css`. Only paths to the existing repository's
  `shared/business-offers.mjs` and `shared/public-capabilities.mjs` changed.
- `tarifs.html.in` is the published public HTML shell (already in Git as
  `tarifs/index.html`) with the cards and comparison replaced by one source
  slot. `subscriptions.js` is the public loader logic without its generated
  layouts. Neither depends on reading a previous release during a build.
- The historical offers preparation, subscription source and pack retirement
  steps are replaced by direct React rendering of monthly and annual cards,
  both with the Pack disabled. The older compatibility assets
  `pricing-purchase-fabc8a9d81.js` and `pricing-offers-2e3df77a13.js`
  are not referenced by this page and remain separate baseline files.
- Tests pin SHA-256 of all three outputs and the public layout contract.
  As served, the loader checks the public offers endpoint without cookies;
  build and parity tests do not run the loader or call any service.
