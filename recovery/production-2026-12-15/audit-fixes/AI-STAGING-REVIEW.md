# AI and ontology staging review

The `13-ai-ontology-stage-guards.patch` applies to the **consolidated** recovered backend (baseline `0fe2c6c`, with earlier patches 05, 06, and 12). Patch 12 replaces the full backend application of patch 02; do not apply both. Patch 05 identifies the previously tested code baseline only; no Stripe setup or testing is in scope for this AI pass.

The combined change limits provider metadata, rechecks current access before returning a saved receipt, imposes an end-to-end request deadline, and prevents an expired request from writing a plan. The separate staging builds reject missing or mismatched project, authentication, or relay configuration. The opt-in workspace staging build also needs the reconciled editable frontend/assets.

Verified locally: 34 focused checks on the combined source, one independent concurrent-approval and replay test across a disposable TLS PostgreSQL restart, and both normal and staging Edge compilation. The related editable candidates passed six HTTP+PostgreSQL flows with fictional accounts and a simulated relay, and desktop/mobile confirmation UI checks with intercepted routes. No real model, customer data, hosted sign-in, or billing calls.

**Not deployed.** The separate empty staging database/schema exists, but the Clerk test app and dedicated staging AI relay are not configured and verified. Do not use production credentials or the live relay as a substitute. Do not deploy fixture builds. Release remains subject to the review and staging gate.