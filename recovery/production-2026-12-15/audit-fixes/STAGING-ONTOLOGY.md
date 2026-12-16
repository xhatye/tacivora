# Consolidated ontology staging candidate

Use `12-staging-ontology-consolidated.patch` on unmodified versioned recovered backend `0fe2c6c` **instead of** the backend application of `02-ai-task-and-plan.patch`. Do not apply both full patches to the same backend. The old shared-only patch remains the offline frontend review instruction.

The normal Edge build and 54 credential-free tests passed. The combined fixture exercises duplicate-plan correction, preserves task deadline and completion status on a rename, waits for explicit confirmation before writing, and saves once on repeated confirmation. It does not call any real AI provider.

This is a candidate for synthetic-only staging, not proof of byte-for-byte production API v75 parity or permission to replace it. The protected staging site, isolated database, Clerk test instance and Stripe sandbox must be confirmed before hosted integration tests. No production service is changed by this patch.