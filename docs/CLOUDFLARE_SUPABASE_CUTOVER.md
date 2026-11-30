# Tacivora hosting cutover

Cloudflare Pages serves the static site. The browser connects directly to the Supabase Edge Function for dossier operations, public AI requests, and checkout session creation. The function uses the existing Clerk instance, Stripe account and Paris database. Stripe Checkout remains hosted by Stripe.

## Build and test

- Set `VITE_TACIVORA_EDGE_URL` to the HTTPS URL of the existing project ending in `/functions/v1/tacivora-api`. Use the existing Clerk publishable key. `npm run build:cloudflare` prepares `dist`. Upload only `dist` with Pages Direct Upload. Use a preview branch before binding the production domain.
- `npm run build:supabase` prepares a Supabase CLI work directory at `artifacts/supabase-edge`. Deploy the function `tacivora-api` to the existing project. The generated `verify_jwt = false` setting lets the function receive Clerk bearer tokens and Stripe-signed webhooks. Clerk and Stripe still verify credentials on their respective routes.
- Configure runtime secrets through the provider, separately from the uploads. Use the existing session-mode PostgreSQL URL, TLS verification, Clerk keys and monitor and backup secrets. Use Stripe sandbox settings for test transactions. Configure the current live prices and the new endpoint’s own signing secret before switching the live webhook. Deploy the Gemma relay on Cloudflare Workers Free using cloudflare/wrangler.toml. Connect it to Supabase with a dedicated secret and keep real dossiers outside this path.
- The function requires execution in Paris. Browser requests and Stripe, monitor and backup URLs use `forceFunctionRegion=eu-west-3`. Check the hosted response’s region and the restrictive CORS headers before using it via the actual domain.

## Release checks

- Leave real dossier activation closed through the migration. Verify sign-in, account recovery, invitations, access withdrawal, review, exports, Stripe Checkout and webhook delivery with fictitious cabinets and sandbox payments. Validate the phone and desktop flows on the final hostname.
- Check the private, encrypted offsite backup from a hosted run and a restore with a fictitious snapshot. The existing Netlify Blobs backup can run from Supabase with the site ID and a designated credential for that backup site. Verify separate storage, schedule, freshness, restore, retention and alert delivery before adopting it. Use a session-mode PostgreSQL connection for the backup lock.
- Record the verified providers, regional behavior, account entitlements and processing terms. Update the privacy notice and versioned processing agreement for the actual deployment and apply the change notice provisions where applicable.
- Preserve the existing DNS records, including mail and verification, before any nameserver change. Confirm the Pages custom domain and certificate, then switch the hostname and the webhook. Confirm sign-in and live Stripe event delivery before retiring the previous API. Make sure previous deployments cannot receive new real dossier traffic before opening real intake. Retain the DNS and webhook rollback values while testing.
- Use the existing launch conditions for real intake. A cabinet needs an active subscription, the current accepted processing agreement and verified hosting, backup, recovery and alerts. Real dossiers use documentary mode.
