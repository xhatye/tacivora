# Tacivora - Brand assets

Prepared 27 October 2026.

## Assets

- `tacivora-symbol-ai.png`: original corporate T / flowing handover ribbon concept generated with the built-in image generation tool. Transparent RGBA PNG, 1254 by 1254 px, alpha range verified as 0 through 255. No wordmark. Use as the generated concept reference; its antialiased raster pixels and faint edge artifacts are less suitable for strict UI palette requirements than the SVG.
- `tacivora-symbol.svg`: separate original deterministic vector interpretation of the same concept, created for crisp UI and favicon rendering. It is not an exact vector trace or proof of pixel-perfect equivalence to the AI image. Uses the four supplied glacier colors only, including transparent interpolation.
- Wordmark should be live text in the locally hosted Mona Sans variable font; do not synthesize a raster wordmark from the PNG.

## Clearspace

The SVG viewBox has 16-unit outer space around its 96-unit visible symbol. Treat external clearspace as a layout responsibility: reserve at least one measured Mona Sans cap height on every side of each logo lockup. Rounded spacing should use the next 8 px grid step. Avoid stretching; preserve the square aspect ratio.

## Palette

Only #2F6BFF, #6FD3FF, #B9F3FF and #8C7BFF are defined in the vector symbol. The gradient naturally interpolates colors. Raster antialiasing and generated pixels are not exact palette swatches; use SVG for strict application palette control.

## Mona Sans

Official source: https://github.com/github/mona-sans
Downloaded from the main branch distribution in `fonts/webfonts/variable/MonaSansVF[wdth,wght,opsz,ital].woff2` as `public/fonts/MonaSansVF.woff2`. The font includes weight, width, optical-size and italic axes. Licensed under SIL Open Font License 1.1; see the included OFL.txt and AUTHORS.txt in `public/fonts`.

Recommended CSS:

```css
@font-face {
  font-family: 'Mona Sans';
  src: url('/fonts/MonaSansVF.woff2') format('woff2');
  font-weight: 200 900;
  font-stretch: 75% 125%;
  font-style: oblique 0deg 12deg;
  font-display: swap;
}
```

## Image generation prompt

Use case: logo-brand. Asset: professional SaaS corporate brand symbol for Tacivora, a French knowledge-transfer platform for accounting firms. Create a single original, beautifully balanced abstract geometric T monogram made from two interlocking flowing ribbon segments, evoking handover, retained knowledge and continuity. Crisp precise silhouette, restrained premium B2B corporate visual, strong small-size readability, subtle glacier gradient using ONLY #2F6BFF #6FD3FF #B9F3FF #8C7BFF. Absolutely no text, letters beyond the abstract T suggestion, no wordmark, no border, no mockup, no shadows outside shape, no texture, no extra ornament, no watermark. Centered symbol with generous transparent negative space around every side, at least one cap-height clearspace; genuinely transparent alpha background. Vector-friendly flat geometry with a controlled gradient, suitable as an app icon and enterprise brand emblem. Do not imitate any existing logo.

The generated image is an original concept, not a trademark clearance. No trademark search or registration has been performed for this symbol.
