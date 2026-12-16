# Tacivora recovered-source audit fixes

These patches are for review, not deployment. They leave the previous six fixes, the main branch and deployment configuration untouched.

| File | Apply to | Purpose |
| --- | --- | --- |
| 01-interview-answer.patch | Dec 15 workspace from the recovery checkpoint | Keep a typed interview answer when marking it for confirmation. |
| 02-ai-task-and-plan.patch | Versioned backend 0fe2c6c; shared-source hunk also applies to the Dec 15 offline demo | Keep dates and completion status omitted by an AI task edit; reject duplicate plan edits before saving. |
| 03-landing-navigation.patch | Dec 15 landing source, from parent directory of landing/ | Open the guided case study and give all four buttons descriptive accessible labels without changing layout. |
| 04-billing-frontend.patch | Dec 15 workspace | Retain annual or monthly choice when returning from canceled checkout. Older links require an explicit choice. |
| 05-billing-backend.patch | Versioned backend 0fe2c6c | Persist the validated interval in the cancel URL. |
| 06-dossier-privacy.patch | Versioned backend 0fe2c6c | Use a shared policy to limit visible source citations to current, authorized evidence. |
| 07-interview-source-sync.patch | Dec 15 workspace | Keep sections with identical answers from changing one another. It does not repair ambiguous old links automatically. |
| 08-demo-storage-and-export.patch | Dec 15 workspace | Keep the demo usable with storage blocked, warn that data is temporary, and retain open points in Markdown exports. |
| 09-demo-concurrency.patch | Dec 15 workspace, after 08 | Read and export a committed snapshot while AI is working and leave writes ordered. |

Run git apply --check before applying each patch to a scratch checkout. Start with the reconciliation recipe in ../README.md. Apply the full AI patch to the versioned backend; use git apply --include='shared/*' on the recovered workspace, which does not include the authenticated ontology service. Do not copy the versioned backend onto the historical workspace. Backend billing and privacy tests use synthetic fixtures and a disposable database. Do not copy a live environment file or a live database URL.

Build the recovered landing and workspace separately with their documented editable source entry points. Run assemble-preview.mjs with the two output directories, the recovery launcher directory and a new destination. It copies built files without modifying their JavaScript. Use only loopback for review.

## Verification

- Recovered backend with the three associated patches, brand-new isolated loopback PostgreSQL instance: 299 passed, 0 failed, 0 skipped.
- Focused offline Chromium checks: interview autosave and separate category updates, workspace and simulated AI tasks, billing cancellation, guided navigation and chapter labels, blocked storage and Markdown/JSON/PDF exports. The added demo concurrency check delays mocked AI and PDF rendering while checking saved data and exports. No live integrations used.
- Still not established: parity between source and deployed backend revision, one default build covering all December 15 routes, live provider behavior. The separate legacy-Pack lifecycle candidate is not included; deployed billing source and runtime behavior need verification. No deployments, live payments or migrations.
