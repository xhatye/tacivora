import {copyFile, readFile, rename, stat, writeFile} from 'node:fs/promises';

import {resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const dist = pathToFileURL(resolve(process.env.TACIVORA_BUILD_DIR || 'dist') + sep);
const api = new URL(process.env.VITE_TACIVORA_EDGE_URL || '');
if (api.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/.test(api.hostname)
  || api.username || api.password || api.port || api.pathname !== '/functions/v1/tacivora-api'
  || api.search || api.hash) {
  throw new Error('VITE_TACIVORA_EDGE_URL must point to the Tacivora Supabase function.');
}
const directories = ['demo','connexion','inscription','demarrer','espace','compte','invitation'];
const workspaceRoutes = ['demo','espace'];
const publicRoutes = JSON.parse(await readFile('artifacts/seo-pages.json','utf8'))
  .map(page=>page.path).filter(route=>route!=='/');
await Promise.all(['404.html', ...directories.map(slug => slug + '/index.html')]
  .map(name => stat(new URL(name, dist))));
// Pages normalizes directory indexes to /route/. Flat HTML preserves the public canonical URLs.
await Promise.all(publicRoutes.map(route=>rename(new URL('.'+route+'/index.html',dist),new URL('.'+route+'.html',dist))));
const headers = [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: no-referrer',
  '  X-Frame-Options: DENY',
  '  Permissions-Policy: camera=(), microphone=(self), geolocation=()',
  ...[...directories.flatMap(slug => ['/'+slug, '/'+slug+'/*']), '/_account', '/_account.html', '/_workspace', '/_workspace.html'].flatMap(path => [
    path,
    '  X-Robots-Tag: noindex, nofollow',
    '  Cache-Control: no-store',
  ]),
];
await Promise.all([
  copyFile(new URL('compte/index.html', dist), new URL('_account.html', dist)),
  copyFile(new URL('espace/index.html', dist), new URL('_workspace.html', dist)),
  writeFile(new URL('_headers', dist), headers.join('\n') + '\n'),
  writeFile(new URL('_redirects', dist),[
    ...publicRoutes.map(route=>route+'/ '+route+' 301'),
    ...workspaceRoutes.map(slug=>'/'+slug+' /_workspace 200'),
    ...directories.map(slug=>'/'+slug+'/* '+(workspaceRoutes.includes(slug)?'/_workspace':'/_account')+' 200'),
  ].join('\n')+'\n'),
]);
