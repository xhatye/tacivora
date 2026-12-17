/**
 * Rebuild 16 public documents and the legal overlay from editable React.
 * All inputs are in this repository. No network, private archives or .env.
 * Run from the repository root with the locked dependencies installed:
 * node ops/release/build-information.mjs <new-output-directory>
 */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { runInNewContext } from 'node:vm';

assert.equal(process.argv.length, 3, 'Specify one new output directory');
const out = resolve(process.argv[2]);
const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../..');
const {outputFiles} = buildSync({
  entryPoints: [join(here, 'information/routes.tsx')],
  format: 'cjs',
  platform: 'node',
  bundle: true,
  write: false,
  packages: 'external',
  jsx: 'automatic',
  loader: {'.css':'empty'},
});
const require = createRequire(import.meta.url);
const mod = {exports:{}};
runInNewContext(outputFiles[0].text, {
  module: mod,
  exports: mod.exports,
  require(name) {
    assert.ok(['react','react/jsx-runtime','lucide-react'].includes(name), name);
    return require(name);
  },
}, { timeout: 5000 });

function once(html, pattern, replacement) {
  assert.equal(html.split(pattern).length, 2, 'Expected exactly one ' + pattern);
  return html.replace(pattern, () => replacement);
}
const pages = new Map();
for (const [slug, view, hydrate] of mod.exports.routes) {
  assert.match(slug, /^(?:ressources\/)?[a-z][a-z-]+$/);
  let html = (hydrate ? renderToString : renderToStaticMarkup)(view);
  if (slug === 'confidentialite') {
    // The historical HTML serializer used this bare boolean attribute.
    html = once(html, 'data-audit-business-privacy="true"', 'data-audit-business-privacy');
  }
  assert.ok(html.startsWith('<main ') && html.endsWith('</main>'), slug);
  if (['pilote','ressources/checklist-passation-comptable','ressources/modele-fiche-passation'].includes(slug)) {
    const kind = slug === 'pilote' ? 'pilot' : 'checklist';
    assert.ok(html.includes('data-business-intake="' + kind + '"'), 'Missing form: ' + slug);
    assert.ok(!html.includes('data-checklist-intake-unavailable'), slug);
  }
  // Existing published shells keep head, scripts, navigation, footer and SEO.
  // Never reuse the old main, even when it happens to match.
  const shell = await readFile(join(root, slug, 'index.html'), 'utf8');
  assert.equal((shell.match(/<main\b/g) || []).length, 1, slug);
  assert.equal((shell.match(/<\/main>/g) || []).length, 1, slug);
  const oldMain = shell.match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
  assert.ok(oldMain, slug);
  assert.ok(!pages.has(slug + '.html'), 'Duplicate route: ' + slug);
  pages.set(slug + '.html', once(shell, oldMain, html));
  if (slug === 'conditions-vente') {
    assert.ok(html.includes('Version du 10 décembre 2026'));
    // Re-render this standalone legacy client module; no compiled JS is edited.
    const terms = `const html=${JSON.stringify(html)};
function render(){
 const main=document.querySelector('main.ac-legal');
 if(main&&main.querySelector('.ac-legal-date')?.textContent!=='Version du 10 décembre 2026')main.outerHTML=html;
}
new MutationObserver(render).observe(document.body,{subtree:true,childList:true});render();`;
    pages.set('sales-terms-fabc8a9d81.js', terms);
  }
}
assert.equal(pages.size, 17, 'Unexpected route count');
await mkdir(out);
await mkdir(join(out, 'ressources'));
for (const [name, content] of pages) {
  await writeFile(join(out, name), content, {flag: 'wx'});
}
console.log('Rebuilt 16 pages and the legal module from React and repository HTML shells.');
