# Landing conversion and guided TVA completion

Run `node build.mjs <snapshot> <empty-output-directory>` on a complete export of Pages deployment 872d795a-61bf-4354-97f1-e4201fd107b3 including _headers and _redirects. Use an empty, separate directory outside the source tree. No workspace bundle or billing change. The static and hydrated business page copies must stay in sync.

For Brave/Playwright tests set CHROMIUM_PATH to the browser executable, TOOL_ROOT to the package containing Playwright, PAGES_TREE to the output directory and run `node test.mjs` and `node ../refresh-1218/review.browser.mjs`. For deployed checks pass an origin without a trailing slash to test.mjs. Local tests mock the business configuration and capture submissions. Live tests do not submit any form, make appointments or enable tracking. Guided TVA completion uses the existing aggregate events and respects the server switch, browser signals and local opt-out. Keep audience measurement off while the public privacy notice states no optional analytics. Calendly opens via an ordinary link only.

The two annual prices are the public HT prices on /tarifs. The calculator estimates labour value from editable hypotheses, not actual customer results.
