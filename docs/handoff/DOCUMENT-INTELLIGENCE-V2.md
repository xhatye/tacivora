# Document intelligence v2

Requested after visual review of v1: remove the generic duplicate grid, preserve Tacivora's own style, reduce clutter, and add capabilities rather than buttons.

## Changes
- One compact, accessible HTML matrix. ReUI / Tablecn serve as design and interaction references (MIT). No upstream UI components copied; their current versions rely on a separate TanStack/Tailwind design stack. Use existing design tokens rather than wholesale adopting another system. Glide is no longer imported by the active matrix; pinned dependency remains for reproducibility until dependency cleanup is validated. Existing marketing bundle untouched.
- Single toolbar, compact row and source counts, search/sort/status filters, keyboard arrows, reusable accounting templates and columns copied from saved matrices. Analyze missing/error/stale/unproven results only by default; full/visible reruns explicit. Review a cell next to its precise source text, with verified-version checks, exact excerpt highlighting, source navigation, per-cell review/reopen/edit and next/previous review. Save and export use existing access model. No real data sent to third parties.
- OpenContracts-inspired structured extraction: targeted French evidence matching, strict missing-document wording, dates/contacts, competing values flagged, exact proofs without retaining complete source text in matrix results. Not OpenContracts' full extraction service. Existing server validates source versions and quotes; AI mode retains existing scoped endpoint and quota. 
- Actual DoclingDocument v1 JSON import (local export from Docling, e.g. docling file.pdf --to json --output ./output). Validate body references, retain reading order, page labels and header-labelled table cells; convert to TXT for existing import API. Browser PDF.js parsing preserves line breaks, page labels and large column gaps. It is not OCR or full PDF rendering; original PDFs are not stored by the current application. Docling's OCR/layout model runtime is not hosted or installed; no Python service or added paid infrastructure. Supported files retain existing 1 MB / 200k text bounds. Unrecognized or unsafe references rejected. Embedded images are not read.
- Chat uses the same source inspector for structured cited answers instead of immediately opening a modal. Existing assistant-ui runtime, composer, citation permission checks and existing card preview retained. Follow-up drafts are never submitted automatically. No model or backend swap.

## Upstream references
https://github.com/keenthemes/reui
https://github.com/sadmann7/tablecn
https://github.com/Open-Source-Legal/OpenContracts
https://github.com/docling-project/docling
https://github.com/docling-project/docling-core
https://www.assistant-ui.com/

Validation: locked dependencies, existing test suite, new structured-extraction/layout/Docling tests, isolated production-style staging build, desktop and mobile fictitious browser checks. Real account integration and full upstream Docling model runtime are not claimed. Do not deploy production without explicit approval.

Isolated demo: explicit attached authorized documents can be searched locally with source citations and a clear no-generation label. Source follow-up attaches the exact authorized version to the composer and prepares the question for human confirmation. No AI endpoint needed for this workflow.
