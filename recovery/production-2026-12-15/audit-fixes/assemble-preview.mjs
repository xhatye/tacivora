import {createHash} from 'node:crypto';
import {copyFile, lstat, mkdir, readFile, readdir} from 'node:fs/promises';
import {dirname, join, relative, resolve, sep} from 'node:path';

const [landingArg, workspaceArg, launcherArg, outputArg] = process.argv.slice(2);
if (process.argv.length !== 6) throw Error('Usage: node assemble-preview.mjs LANDING_DIST WORKSPACE_DIST LAUNCHER NEW_OUTPUT_DIR');
const [landing, workspace, launcher, output] = [landingArg, workspaceArg, launcherArg, outputArg].map(p => resolve(p));
for (const input of [landing, workspace, launcher]) {
  if (output === input || output.startsWith(input + sep) || input.startsWith(output + sep)) throw Error('Output must be separate from inputs');
}
await mkdir(output); // Refuses to overwrite a previous preview.
const dist = join(output, 'dist');
const seen = new Map();
const known = new Set(['Preview.mjs','READ-ME.txt','Start-Tacivora-Source-Preview.cmd','asset-aliases.json']);
for (const name of known) {
  const file = join(launcher, name);
  if (!(await lstat(file)).isFile()) throw Error('Invalid launcher file: ' + name);
  await copyFile(file, join(output, name));
}
const digest = value => createHash('sha256').update(value).digest('hex');
async function addTree(root, directory, source) {
  for (const entry of (await readdir(directory, {withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.') || entry.name.endsWith('.map')) continue;
    const input = join(directory, entry.name);
    if (entry.isDirectory()) { await addTree(root, input, source); continue; }
    if (!entry.isFile()) throw Error('Unexpected non-file: ' + input);
    let rel = relative(root, input);
    if (rel === 'workspace.html' && source === 'workspace') rel = '_workspace.html';
    if (rel === 'index.html' && source === 'workspace') continue;
    const path = rel.split(sep).join('/');
    const prior = seen.get(path);
    if (prior) {
      // Landing public artwork is the verified release copy. Build assets must never clash.
      if ((path.startsWith('assets/') || /\.(?:mjs|js|css|html)$/i.test(path)) && digest(await readFile(input)) !== digest(await readFile(prior))) {
        throw Error('Conflicting generated asset: ' + path);
      }
      continue;
    }
    const target = join(dist, rel);
    await mkdir(dirname(target), {recursive:true});
    await copyFile(input, target);
    seen.set(path, input);
  }
}
await addTree(landing, landing, 'landing');
await addTree(workspace, workspace, 'workspace');
for (const required of ['index.html','_workspace.html']) if (!seen.has(required)) throw Error('Missing built entry: '+required);
console.log('Assembled ' + seen.size + ' local preview files (no generated JavaScript modified).');
