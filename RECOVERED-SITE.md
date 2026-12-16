# Tacivora recovered website source — review only

This branch puts editable recovered frontend files in their normal source locations. It contains the restored blue landing, the recovered dashboard/demo, and the six recovered resource guides. It does not represent a complete copy of production, and no deployment workflow is added.

The Windows checkout and Dec 16 backup mostly match the older published GitHub recovery snapshot; their landing sources contain a redesign not served by the site. This branch instead combines the editable landing and workspace material recovered from the approved release's source history with the source-only review build. The Windows review release matching production is a compiled reference, not an editable checkout; it is not included here.

The unchanged inherited backend is the existing recovered source, not a reconstruction of the live v75 API. The approved live Cloudflare site, Clerk, accounts, billing, and live database are untouched. Do not merge this branch as production.

Local review: use the existing lockfile, populate landing/public with the hash-verified assets described by landing/asset-manifest.json and chapter-media.json, and run npm run build:release-review in a fresh checkout. That command deliberately builds without live authentication or API bindings. No media capture, database archive, environment files, deployment approvals, tokens, or compiled bundles are added here. The code used in the review build was verified in prior passes; this branch does not claim newly run tests or a fully self-contained production artifact.
