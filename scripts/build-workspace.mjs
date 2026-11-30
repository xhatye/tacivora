import {build,loadEnv} from 'vite';

const env=loadEnv('production',process.cwd(),'');
const edge=env.VITE_TACIVORA_EDGE_URL||'https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api';
const publicKey=env.VITE_CLERK_PUBLISHABLE_KEY||env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY||'';
if(!publicKey.startsWith('pk_live_')){
 throw new Error('Hosted workspace requires the production Clerk publishable key matching its server.');
}

const output=process.env.TACIVORA_BUILD_DIR||'artifacts/workspace-build';
await build({define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':JSON.stringify(edge)},build:{outDir:output,rollupOptions:{input:'workspace.html'}}});
const {readFile}=await import('node:fs/promises');
const manifest=JSON.parse(await readFile(output+'/.vite/manifest.json','utf8'));
const account=Object.values(manifest).find(entry=>entry.name==='AccountApp');
if(!(await readFile(output+'/'+account.file,'utf8')).includes(edge))throw Error('Hosted API URL missing from compiled workspace.');
