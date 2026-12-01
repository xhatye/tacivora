// Staging-only build. Never deploy this directory to the production Pages project.
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, rm, mkdir, readdir, stat } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const baseline = join(root, 'site-baseline');
const buildDir = join(root, 'artifacts', 'staging-workspace-build');
const output = join(root, 'artifacts', 'staging-release', 'site');
await stat(join(baseline, 'index.html'));
await rm(buildDir, { recursive: true, force: true });
await rm(output, { recursive: true, force: true });
await build({
  configFile: false, root, envDir: false, envPrefix: 'TACIVORA_STAGING_PUBLIC_',
  plugins: [react()],
  define: {
    'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(''),
    'import.meta.env.VITE_TACIVORA_EDGE_URL': JSON.stringify('')
  },
  build: {
    outDir: buildDir, sourcemap: false, manifest: true,
    rollupOptions: { input: join(root, 'workspace.html') }
  }
});
const result = spawnSync(process.execPath, ['scripts/prepare-workspace-release.mjs'], {
  cwd: root, stdio: 'inherit',
  env: { ...process.env, TACIVORA_WORKSPACE_BASELINE: baseline,
    TACIVORA_WORKSPACE_BUILD: buildDir, TACIVORA_WORKSPACE_RELEASE: output }
});
if (result.error || result.status !== 0) throw result.error || Error('Staging assembly failed');

const marketing = spawnSync(process.execPath, ['scripts/apply-landing-yc.mjs', output], {cwd:root,stdio:'inherit'});
if (marketing.error || marketing.status !== 0) throw marketing.error || Error('Landing overlay failed');

const disabled = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tacivora - Test</title></head><body><main><h1>Environnement de test Tacivora</h1><p>Les comptes, paiements et dossiers reels sont desactives. Utilisez exclusivement les donnees fictives.</p><a href="/demo/">Ouvrir la demonstration</a> | <a href="/">Accueil</a></main></body></html>';
const blockedRoutes = ['connexion', 'inscription', 'demarrer', 'espace', 'compte', 'invitation'];
for (const route of blockedRoutes) {
  await mkdir(join(output, route), { recursive: true });
  await writeFile(join(output, route, 'index.html'), disabled);
}
await writeFile(join(output, '_account.html'), disabled);
await writeFile(join(output, 'staging-disabled.html'), disabled);
await writeFile(join(output, '404.html'), disabled);
const redirects = (await readFile(join(baseline, '_redirects'), 'utf8'))
  .split(/\r?\n/).filter(line => !/^\/(?:connexion|inscription|demarrer|espace|compte|invitation|demo)(?:[\s/]|$)/.test(line)).filter(Boolean);
for (const route of blockedRoutes) {
  redirects.push('/' + route + ' /staging-disabled 302', '/' + route + '/* /staging-disabled 302');
}
redirects.push('/demo /_workspace 200', '/demo/* /_workspace 200');
await writeFile(join(output, '_redirects'), redirects.join('\n') + '\n');

await writeFile(join(output, '_headers'), [
  '/*',
  '  X-Robots-Tag: noindex, nofollow, noarchive',
  '  Cache-Control: no-store',
  '  X-Content-Type-Options: nosniff',
  '  X-Frame-Options: DENY',
  '  Referrer-Policy: no-referrer',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
  "  Content-Security-Policy: default-src 'self'; connect-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob: data:; worker-src 'self' blob:; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'none'",
  ''
].join('\n'));
await writeFile(join(output, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
await rm(join(output, 'sitemap.xml'), { force: true });
await rm(join(output, '.vite'), { recursive: true, force: true });

async function scan(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink() || /^(?:_worker\.js|functions|\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.git)$/i.test(entry.name)) throw Error('Forbidden staging entry: ' + path);
    if (entry.isDirectory()) await scan(path);
    else if (/\.(?:html?|js|mjs|json|css|txt|map|pem|key)$/i.test(entry.name)) {
      const body = await readFile(path, 'utf8');
      if (/-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|\b(?:sk_live_|rk_live_|sk_test_|rk_test_|whsec_|sb_secret_)[A-Za-z0-9_-]{20,}/.test(body)) throw Error('Possible secret found in ' + path);
    }
  }
}
await scan(output);
console.log('STAGING BUILD READY: ' + output);
console.log('Only upload to tacivora-staging. No account or payment flows are enabled. Do not enter real data.');
