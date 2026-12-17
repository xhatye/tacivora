import {build} from 'esbuild';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const read = name => readFile(join(import.meta.dirname, name), 'utf8');

async function renderLayouts() {
  // Compile only the local TSX entry and its source imports. Use the repository's
  // pinned React installation from memory, without generating a browser bundle.
  const result = await build({
    absWorkingDir: import.meta.dirname,
    entryPoints: ['render.tsx'],
    platform: 'node', format: 'esm', jsx: 'automatic', bundle: true, write: false,
    plugins: [{
      name: 'local-react',
      setup(b) {
        b.onResolve({filter: /^react(-dom)?\//}, ({path}) =>
          ({path: import.meta.resolve(path), external: true}));
      }
    }]
  });
  const url = 'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64');
  return (await import(url)).layouts;
}

export async function buildPricing() {
  const layouts = await renderLayouts();
  const shell = (await read('tarifs.html.in')).split('<!--TACIVORA_PRICING-->');
  if (shell.length !== 2) throw new Error('Expected exactly one pricing slot');
  return {
    'tarifs.html': shell.join(layouts[0]),
    'abonnements-151226.js': 'const layouts=' + JSON.stringify(layouts) + ';\n' + await read('subscriptions.js'),
    'pricing-offers-2e3df77a13.css': await read('audit-pricing.css'),
  };
}

if (import.meta.main) {
  const dir = process.argv[2];
  if (!dir || process.argv.length !== 3) throw new Error('Pass one new, empty output directory path');
  const files = await buildPricing();
  await mkdir(dir);
  for (const [file, text] of Object.entries(files)) {
    await writeFile(join(dir, file), text, {flag: 'wx'});
  }
}
