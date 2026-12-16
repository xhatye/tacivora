# Shared software interaction transitions

Published https://62d31877.tacivora.pages.dev, software key6c9778a6e9. API56 and restored pre-Dust application behavior remain unchanged.

The requested shared motion layer is `src/software-motion.css`, bundled with the accepted rollback stylesheet. It is scoped to `body[data-software-motion]`; the build adds this attribute only to the nine private software/account entrypoints. Every existing baseline public file, including the landing, remains byte-identical.

## Motion rules

- 110ms for background, text, border, shadow, opacity and hover feedback;70ms for small press feedback;150ms for menus/icons/small surfaces;240ms for side panels and supported expanding details.
- Buttons, links, summary elements, accessible clickable roles, focusable controls, fields, selectors and checkbox/radio labels share explicit transitions. No `transition:all`, action delay, continuous decorative animation or new animation library.
- Standard model menu and native popovers use opacity/translation/scale with `display` and `overlay` discrete transitions, including `@starting-style`, so opening and closing animate. Its chevron rotates. The usage content remains mounted after first opening to avoid a height jump on close; placement measures layout dimensions rather than animated dimensions.
- Dialogs, tab panels and side surfaces share a short entrance; supported native details interpolate height. Existing focus, navigation and save logic remain owned by the original application. React-unmounted dialogs retain their existing immediate removal behavior; this change does not add state-machine delays to application actions.
- `prefers-reduced-motion:reduce` suppresses movement and long transitions across these private pages. Hover feedback is limited to devices supporting hover.

References: [Carbon motion guidance](https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview), [MDN overlay transitions](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overlay), [MDN starting-style](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40starting-style). The chosen durations are Carbon's productive-motion tokens rather than a claim that one universal software standard exists.

## Verification

`tests/software-motion.browser.mjs` measures actual browser animations rather than only checking CSS strings. Normal/reduced motion,1440/390, light/dark:75 visible home controls plus29/25 dossier controls share the motion durations; the Standard popup has real150ms opening and closing animations, closes without a height jump, respects Escape and outside dismissal. Tabs, search dialog, dossier navigation, reduced movement and landing exclusion pass without page errors/overflow.

Original dashboard/theme/model regression passes1440/390 light/dark. Actual Clerk forms load without submission. TypeScript passes; client scan785 files/19 known variables clean. Evidence: `artifacts/software-rollback-release/motion-qa/{checks,live}.json` and existing QA folders. Build only via `prepare-software-rollback.mjs`; do not reintroduce the rejected App/Dust source.
