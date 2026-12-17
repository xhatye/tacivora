import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {build} from 'esbuild';

const root = new URL('../', import.meta.url);
const edge = new URL('artifacts/supabase-edge/supabase/functions/tacivora-api/', root);
const lock = JSON.parse(await readFile(new URL('package-lock.json', root), 'utf8'));
const ca = await readFile(new URL('server/certs/supabase-ca.crt', root), 'utf8');
const resumptionBriefProfile = process.env.TACIVORA_RESUMPTION_AI_PROFILE ?? 'off';
if (!['off','opt-in'].includes(resumptionBriefProfile)) throw new Error('Invalid brief deployment profile.');
const result = await build({
  entryPoints: ['server/supabase-edge.mjs'],
  absWorkingDir: import.meta.dirname + '/..',
  bundle: true,
  packages: 'external',
  outfile: 'app.mjs',
  platform: 'node',
  target: 'es2024',
  format: 'esm',
  banner: {js: 'import { Buffer } from "node:buffer";'},
  define: {
    'process.env.TACIVORA_POSTGRES_CA': JSON.stringify(ca),
    __TACIVORA_RESUMPTION_AI_RELEASE__: JSON.stringify(resumptionBriefProfile === 'opt-in'),
  },
  plugins: [{
    name: 'exclude-unavailable-host-integrations',
    setup(plugin) {
      // On Supabase, AI calls Google directly and backups use the existing Netlify store.
      // The Vercel-only Microsoft connector is disabled. Browser-side file import is separate.
      plugin.onResolve({filter: /^(?:ai|@vercel\/blob|@vercel\/connect|pdf-parse|mammoth)$/},
        args => ({path: args.path, namespace: 'unavailable-on-supabase'}));
      plugin.onLoad({filter: /.*/, namespace: 'unavailable-on-supabase'},
        () => ({contents: 'throw new Error("Integration unavailable on Supabase Edge Functions");'}));
    },
  }],
  metafile: true,
  write: false,
});
const imports = {};
for (const item of Object.values(result.metafile.outputs).flatMap(output => output.imports)) {
  const name = item.path;
  if (!item.external || name.startsWith('node:')) continue;
  const version = lock.packages['node_modules/' + name]?.version;
  if (!version) throw new Error('Edge dependency missing from the lockfile: ' + name);
  imports[name] = 'npm:' + name + '@' + version;
}
await mkdir(edge, {recursive: true});
await Promise.all([
  writeFile(new URL('app.mjs', edge), result.outputFiles[0].contents),
  writeFile(new URL('deno.json', edge), JSON.stringify({imports}, null, 2) + '\n'),
  writeFile(new URL('index.ts', edge), [
    'import {createServer} from "node:http";',
    'import {createSupabaseHandler} from "./app.mjs";',
    'createServer(createSupabaseHandler()).listen(9999);',
    '',
  ].join('\n')),
  writeFile(new URL('../../config.toml', edge), [
    'project_id = "tacivora-edge"',
    '',
    '[functions.tacivora-api]',
    '# The existing Clerk checks and Stripe signature checks authenticate each route.',
    'verify_jwt = false',
    '',
  ].join('\n')),
]);
console.log('Tacivora Edge Function prepared. No production configuration or credentials included.');
