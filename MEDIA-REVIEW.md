# Rebuilding the recovered public frontend

This branch is for review. It does not update live Tacivora, the public API, sign-in or Stripe.

1. In a clean checkout of this branch, install its locked Node dependencies with `npm ci`.
2. Run `node scripts/materialize-public-media.mjs`. For the 92 permitted media paths, it reuses matching repository files and fetches the 21 release-specific files only from the fixed immutable December 15 Pages hostname. Every byte count and SHA-256 must match. It refuses to overwrite different bytes or follow symlinks or redirects. Copy only into `landing/public`, not the original `public`.
3. Run `npm run build:release-review`, then serve `release-review-dist` on localhost. This deliberately does not enable hosted services. The ordinary dev entry is not this recovered landing.

If the archived Pages URL becomes unavailable, use separately preserved approved media with the exact manifest hashes. `--offline` checks/install-copies the assets it has locally and reports missing paths. No implicit downloads occur as part of a standard build.

This makes the recovered public interface reproducible with its verified media, not a byte-identical rebuild of all of production. See `API-SOURCE-PROVENANCE.md` for the separate, still incomplete editable backend recovery.

The full review build compiled from a fresh GitHub checkout with all 92 verified assets. The review TypeScript project follows the real preview entry points, not historical unused model settings left in the repository. No production service or test suite was invoked.
