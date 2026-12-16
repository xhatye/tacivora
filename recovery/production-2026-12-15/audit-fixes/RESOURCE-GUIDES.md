# Resource guide recovery

Apply `11-resource-guide-routes.patch` after the refined unified review patch (10). It restores the six published guide links, their recovered editable React articles, SEO entries, and the resource index. The earlier four guide routes remain available.

The isolated source build and all nine available unit tests passed. Chromium visited all six restored routes with and without JavaScript (12 passes): canonical URLs, sitemap entries, article body, return links, and index link/title/intro cards checked. No missing assets, browser errors, or external requests. The captured reference contained the index, not all article HTML; article content was verified against recovered editable source.

The offline checklist deliberately does not collect email addresses, submit forms, trigger analytics, or deliver a download. This does not certify the hosted intake workflow. Keep the existing production service unchanged until a separate, synthetic staging integration is verified. This is a review patch, not a production deployment.