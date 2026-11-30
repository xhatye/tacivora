import {cp,readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,relative,join} from 'node:path';
import {createHash} from 'node:crypto';

const baseline=resolve(process.env.TACIVORA_WORKSPACE_BASELINE||'../tacivora-footer-only-20261127/site');
const build=resolve(process.env.TACIVORA_WORKSPACE_BUILD||'artifacts/agent-workflow-build');
const output=resolve(process.env.TACIVORA_WORKSPACE_RELEASE||'artifacts/agent-workflow-release/site');
const shell=await readFile(join(build,'workspace.html'),'utf8');
if(!shell.includes('assets/workspace-')||!shell.includes('noindex,nofollow'))throw Error('Workspace build missing.');
const routes=['demo','espace','connexion','inscription','demarrer','compte','invitation'];
const allowed=new Set(['_workspace.html','_account.html',...routes.map(route=>route+'/index.html')]);
async function files(folder,prefix=''){
 const rows=[];
 for(const entry of await readdir(folder,{withFileTypes:true})){
  const name=prefix+entry.name;
  if(entry.isDirectory())rows.push(...await files(join(folder,entry.name),name+'/'));else rows.push(name);
 }
 return rows;
}
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex');
const before=await files(baseline);
await mkdir(output,{recursive:true});await cp(baseline,output,{recursive:true});
for(const name of await files(join(build,'assets'))){
 const target=join(output,'assets',name),source=join(build,'assets',name);
 if(before.includes('assets/'+name)&&await hash(target)!==await hash(source))throw Error('Immutable asset collision: '+name);
 await cp(source,target);
}
for(const name of allowed){await mkdir(resolve(output,name,'..'),{recursive:true});await writeFile(join(output,name),shell)}
const changed=[];
for(const name of before)if(await hash(join(baseline,name))!==await hash(join(output,name)))changed.push(name);
if(changed.some(name=>!allowed.has(name)))throw Error('Unexpected public page change: '+changed.join(', '));
const report={preparedAt:new Date().toISOString(),baseline,output,changed,publicPagesUnchanged:true,
  addedAssets:(await files(join(build,'assets'))).length,entry:relative(build,join(build,'workspace.html'))};
await writeFile(resolve(output,'../release.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
