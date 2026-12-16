# Illustrated first-trial kit — 4 December 2026

**Superseded after rejection of the nested-folder metaphor and participant block.** See `docs/LANDING_SINGLE_DOSSIER_2026-12-04.md`. Only the generated source-document image is retained in the current preview; the folder icon and group portrait are excluded. The prompts below remain process history.

The user found the text-only central folder insufficiently understandable and asked for generated icons/images. The reveal sequence is retained, with a more explicit visual kit inside the single blue folder: a client dossier, an instruction with its source, and three participants. Each has a short label and explanation. The instruction example is “Vérifier les pièces du vendredi”, with its associated procedure. The original title, native scroll behavior, fixed text, no-arrow constraint and link to `/pilote` are preserved.

## Generated assets

The two retained assets were generated with the built-in image tool, requesting true transparency. They are editorial object cutouts, not provider logos. A third, generated group portrait was explicitly rejected by the user during work. **Do not use that portrait.** It is removed from `public/`, excluded from the preview builder and replaced by the three written roles. Its original PNG remains only as rejected process history under `artifacts/start-visuals/original/`. The retained original PNGs are kept there too.

| Asset | Saved path | Final size |
| --- | --- | --- |
| Client folder | `C:/Users/eytha/Documents/Codex/2026-10-27/referenced-chatgpt-conversation-this-is-an/work/tacivora/public/brand/start-client.webp` | 384 × 384, 17,000 bytes |
| Consigne and source | `C:/Users/eytha/Documents/Codex/2026-10-27/referenced-chatgpt-conversation-this-is-an/work/tacivora/public/brand/start-source.webp` | 384 × 384, 16,760 bytes |

Total retained image payload: 33,760 bytes. `scripts/prepare-start-visuals.mjs` processes only `client` and `source`, resizes proportionally to a 384px maximum edge and converts to WebP quality 0.9 using the existing browser, preserving transparent backgrounds. No crop or semantic image edit is performed. Transparency and subject alpha are inspected in `artifacts/start-visuals/processing.json`.

## Presentation

The blue cover is slightly wider to accommodate three open columns, without nested card boxes. The first two items have images; the third names the three roles — Transmet, Relit, Reprend — without faces or a portrait. On mobile, these become compact rows. Images use `object-fit: contain` and fixed dimensions. A small client-folder cutout also appears in the center of the initial state, then fades before the expanded folder content appears. The content and images reveal by opacity only; only the separate blue cover scales. Text remains in fixed grid positions throughout scrolling. The panel remains 600px high with the existing short sequence and reduced-motion/short-screen fallback.

The preview builder references version `start-4`, adds the two presentation files and two WebP assets, explicitly excludes the rejected portrait, and preserves all 507 baseline files except root index byte for byte. It keeps preview noindex metadata. Production remains d8adb553. Current review preview: https://734d33d5.tacivora.pages.dev/#premier-dossier.

## Verification

The existing scroll-coordinate tests now also verify that two illustration images load, preserve their aspect ratio, and accompany explicit labels; the rejected portrait must be absent and all three written roles must be present. The earlier local illustrated layout passed at 1440/1120/768/390px; final hosted checks validate the portrait-free layout. Evidence: `artifacts/landing-illustrated-qa/` and `artifacts/landing-illustrated-hosted-qa/`.

Final portrait-free hosted checks pass at 1440/390px, including absence of a portrait element, two loaded images with preserved aspect ratio, three written roles, no arrow characters, fixed text coordinates, reverse/release, reduced motion and containment. No browser errors. The Pages API confirms production is still d8adb553.

## Final generation prompts

### client

Create a premium editorial photographic cutout for a French professional accounting-software website. Square composition, truly transparent background. Tangible realistic materials, careful studio photography, soft neutral daylight, restrained cobalt blue #0047FF, warm white and light brushed metal. Simple silhouette recognizable at 120 pixels. Center the subject with breathing room. Refined and practical, not cartoon, not clay, not a futuristic technology icon. No words, letters, logos, arrows, checkmarks, sparkles, decorative UI or watermark. No colored background or ground plane; preserve clean transparent edges. Subject: one real cobalt-blue tabbed client folder standing slightly open, holding a few cream-white paper sheets with faint neutral gray horizontal rules. A small brushed-metal label holder on the spine. Three-quarter frontal view, physically plausible paper and folder construction. The folder and papers must be the unmistakable main subject. Not a briefcase or an app window.

### source

Create a premium editorial photographic cutout for a French professional accounting-software website. Square composition, truly transparent background. Tangible realistic materials, careful studio photography, soft neutral daylight, restrained cobalt blue #0047FF, warm white and light brushed metal. Simple silhouette recognizable at 120 pixels. Center the subject with breathing room. Refined and practical, not cartoon, not clay, not a futuristic technology icon. No words, letters, logos, arrows, checkmarks, sparkles, decorative UI or watermark. No colored background or ground plane; preserve clean transparent edges. Subject: two real white document sheets offset slightly, held together by a large refined cobalt-blue metal paperclip. One sheet has a few clear dark-gray ruled lines and one cobalt highlighted line, the other resembles a printed source document. Include a small blue binder tab at the upper edge to make the pair easy to distinguish. Three-quarter frontal view. The visual should mean an instruction with its supporting document. No envelope, no folder, no magnifying glass.

### team — REJECTED, DO NOT USE

Create a premium editorial photographic cutout for a French professional accounting-software website. Square composition, truly transparent background. Tangible realistic materials, careful studio photography, soft neutral daylight, restrained cobalt blue #0047FF, warm white and light brushed metal. Simple silhouette recognizable at 120 pixels. Center the subject with breathing room. Refined and practical, not cartoon, not clay, not a futuristic technology icon. No words, letters, logos, arrows, checkmarks, sparkles, decorative UI or watermark. No colored background or ground plane; preserve clean transparent edges. Subject: an authentic editorial group portrait cutout of exactly three adult accounting colleagues, two women and one man, approximately 30 to 50 years old, standing side by side in a relaxed professional pose, head and shoulders to mid chest visible. Contemporary light-gray, warm-white and muted blue office clothing, one subtle cobalt accent. Natural expressions, approachable and calm, realistic faces and hair, equal visual prominence, balanced group silhouette. No badges, no names, no props, no office background. This represents three complementary participants in a handover trial, not customer testimonials.

