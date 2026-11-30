process.env.TACIVORA_RELEASE_DIR='artifacts/product-suite-release/site';
process.env.TACIVORA_QA_DIR='artifacts/product-suite-qa';
process.env.TACIVORA_SUITE_CHECK='1';
await import('./cohesion.browser.mjs');
