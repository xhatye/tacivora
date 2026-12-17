# Minimal navigation and stable landing page
This release is a Pages-only overlay over the verified 1,014-file r6 deployment.
It replaces the three identical workspace wrappers and only the listed marketing paths.
Supabase, Clerk, Stripe, routing and security headers are unchanged. Existing Pages
deployment eb1436df-bcd6-491b-b800-a17a62ab4863 remains the rollback target.
This does not enable automatic deployment.

`bash ops/release/minimal/rebuild.sh <new scratch directory>` rebuilds the exact
workspace from the checked source and verifies its manifest. The public overlay in
`marketing/` is reviewed separately; `marketing.sha256` records its exact bytes.
The screenshot assets were captured from the fictional public Atelier Lumière
dossier with external access blocked. They contain no signed-in data.
