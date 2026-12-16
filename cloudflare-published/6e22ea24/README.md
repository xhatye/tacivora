# Tacivora: published Cloudflare frontend

This copy captures 198 verified public paths from Pages deployment `6e22ea24-5370-4ca4-a42a-1351a4303ecd`, including the homepage, pricing page, demo, and ten linked guides.

- `site/` contains the bytes served to unauthenticated visitors. `manifest.json` records route names and SHA-256 checksums. These are release artifacts, not original editable source.
- It does not contain the private workspace or its data, function source, routing configuration, server/database exports, source maps, or secret keys. Bundles may reference production APIs. Do not serve this directory as a staging site or connect automatic deployment to it.
- The current Cloudflare Pages project is Direct Upload. Keep the existing deployment and GitHub backup intact. To wire future changes to the site, reconcile the editable build with this reference, verify the live routes and integration settings, then use an initially manual GitHub Actions → Wrangler Direct Upload to the existing Pages project. Enable automatic `main` releases only once that first release has been verified. See the [Cloudflare workflow guide](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).
