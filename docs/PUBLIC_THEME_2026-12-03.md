# Public secondary page theme — 3 December 2026

## Authorized scope

The user narrowed the request to `/tarifs`, `/securite`, `/pilote`, `/faq`, then requested a white chat launcher with a blue speech bubble and an updated browser icon. Earlier requests concerning the loading screen, cookies, other public pages, login and signup were canceled. No software interface, business text, payment activation or legal content changes are included.

## Implementation

`public/public-theme.css` scopes the page treatment through the existing main classes: `.pricing-page`, `.security-page`, `.pw-pilot`, `.public-faq`. The four pages use #EFEFEF backgrounds, white cards, #F3F3F1 insets, #0047FF details and dark readable text. Both pricing cards are light, fixing the previous white text on a pale blue Team card. The security example and 14-day trial panel use light neutral surfaces. FAQ categories retain their existing accordion and navigation behavior. The scrolling navigation retains its geometry with readable dark text and a blue action button.

The public `.tg-launcher` has a white shell, a blue speech bubble and white dots. Its unread badge, open/close state and conversation panel are preserved. Other public page layouts are unchanged.

The favicon uses the existing approved `brand/tacivora-symbol.svg`, with no new logo design. Outputs are SVG, transparent 96px PNG fallback, an ICO containing PNG frames at 32, 48 and 180 pixels, plus a separate 180px Apple icon. Icon references are versioned to avoid the old cached tab icon. PNG signatures and dimensions in all ICO directory entries were verified.

## Release preparation and preservation

Run `node scripts/prepare-secondary-theme.mjs`. It starts from `artifacts/grain-landing-release/site` and produces `artifacts/secondary-theme-release/site`. Do not replace this with a general marketing rebuild: editable marketing source diverges from the preserved production layout. The source `index.html` also receives the stylesheet and icon references for future builds.

The complete release preserves 470 existing files byte for byte. All 27 HTML bodies and all 281 JavaScript files are unchanged. Existing HTML head changes are restricted to favicon references and the public stylesheet link. Account and workspace entry points receive only the requested icon update, with no public stylesheet or app bundle changes.

## Verification

`tests/secondary-theme.browser.mjs` verifies 1440, 768 and 390px widths; gray page and white launcher colors; icon references; opening and closing chat; pricing amounts and comparison anchor; every accordion answer; FAQ category navigation; pilot message preparation without opening or sending email; light surfaces under an OS dark preference; no horizontal overflow or page errors. Effective foreground/background text contrast is checked in each main region, including expanded answers and the prepared message. The lowest observed ratio is 5.37:1. Separate checks cover the scrolling header and its action button. Screenshots are saved in the corresponding QA artifact directories.

Preview `https://9ef5a780.tacivora.pages.dev` passed all four pages at 1440/768/390px. Production release `https://937a388f.tacivora.pages.dev` is published at `https://www.tacivora.com`. Preview reports and images are in `artifacts/secondary-theme-preview-qa`; final public-domain checks are saved in `artifacts/secondary-theme-production-qa`.

Final production checks passed all four pages at 1440 and 390px, including expanded answers, the prepared pilot message, scrolling navigation, category navigation and chat opening/closing. No page errors, horizontal overflow or contrast failures were found. Nine live page/style/icon responses returned 200 and matched the release bytes. Cloudflare reports `937a388f` as the successful canonical production deployment.
