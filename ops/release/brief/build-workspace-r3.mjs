import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFile,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'vite';
import react from '@vitejs/plugin-react';

const sha=value=>createHash('sha256').update(value).digest('hex');
const [publicAccountBundle,publicWorkspaceWrapper]=process.argv.slice(2);
if(!publicAccountBundle||!publicWorkspaceWrapper) throw Error('Provide the exact public AccountApp bundle and _workspace document.');
const originals={
  account:'f5f6ec9b43d3abe54ed07ca5f9fad068fabf4f2b49751dbbc1c9d1fd6e3b263a',
  wrapper:'ac3dbb6f911b763d614d0a426f8d87bcc647d2c6c229c598c91ab16b16c0c8c7',
};
const [account,wrapper]=await Promise.all([publicAccountBundle,publicWorkspaceWrapper].map(f=>readFile(f,'utf8')));
assert.equal(sha(account),originals.account,'Published AccountApp drift');
assert.equal(sha(wrapper),originals.wrapper,'Published wrapper drift');

const settingsFingerprints={
  clerk:'3a382b05f8ee3073da2364451ec3e9a9698b2f881325ab2042e742fd403c0a35',
  api:'543353ed3f87b5ac481878673851f747986ce7624941dcc4d50215fd3634ebcc',
};
function bind(pattern,digest) {
  const matches=[...new Set(account.match(pattern))].filter(value=>sha(value)===digest);
  assert.equal(matches.length,1,'Expected one live public setting');
  return matches[0];
}
const clerk=bind(/pk_live_[A-Za-z0-9_+=/-]+/g,settingsFingerprints.clerk);
const api=bind(/https:\/\/[0-9a-z-]+\.supabase\.co\/functions\/v1\/[a-z-]+/g,settingsFingerprints.api);
const namespace='assets/tacivora-workspace-20261217-r3';
const output='qa/build';
const base='/'+namespace+'/';
await build({
 configFile:false,envFile:false,mode:'production',cacheDir:'qa/vite-cache',
 plugins:[react()],publicDir:false,base,
 define:{
   'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY':JSON.stringify(clerk),
   'import.meta.env.VITE_TACIVORA_EDGE_URL':JSON.stringify(api),
 },
 build:{outDir:output,assetsDir:'',manifest:true,sourcemap:false,reportCompressedSize:false,
   rollupOptions:{input:{workspace:'workspace.html'}}},
});
const manifest=JSON.parse(await readFile(output+'/.vite/manifest.json','utf8'));
const assetFiles=(await readdir(output,{withFileTypes:true})).filter(f=>f.isFile()&&f.name!=='workspace.html').map(f=>f.name).sort();
const controls=assetFiles.filter(file=>/^AccountApp-.*\.js$/.test(file));
assert.equal(controls.length,1);
const authBundle=await readFile(output+'/'+controls[0],'utf8');
assert.ok(authBundle.includes(clerk)&&authBundle.includes(api),'Expected both bindings in AccountApp');
assert.ok(authBundle.includes('/follow-up')&&authBundle.includes('vatFollowUpWriteEnabled'),'Expected the default-off writer gate');
const outputPath='qa/assets-only/'+namespace;
await mkdir(outputPath,{recursive:true});
const files=[];
for(const file of assetFiles){
  assert.match(file,/^[a-zA-Z0-9_.-]+\.(?:js|mjs|css|woff2|svg|png|webp)$/);
  assert(!file.endsWith('.map'),'No source map allowed');
  const bytes=await readFile(output+'/'+file);
  assert(!bytes.toString().includes('sourceMappingURL=data:'),'No bundled source map allowed');
  await copyFile(output+'/'+file,outputPath+'/'+file);
  files.push({path:namespace+'/'+file,bytes:bytes.length,sha256:sha(bytes)});
}
const index=manifest['workspace.html'];
assert.ok(index?.isEntry&&index.css?.length===1,'Unexpected Vite workspace bundle layout');
const old={entry:'/assets/workspace-6TnfPpcn-entry-075625c81d-offers-121aa42e18.js',css:'/assets/workspace-BlOsZQyI.css'};
const next={entry:base+index.file,css:base+index.css[0]};
assert.equal(wrapper.split(old.entry).length,2);
assert.equal(wrapper.split(old.css).length,2);
const proof=wrapper.replace(old.entry,next.entry).replace(old.css,next.css);
assert.equal(proof.replace(next.entry,old.entry).replace(next.css,old.css),wrapper);
await mkdir('qa/preview-diff',{recursive:true});
await writeFile('qa/preview-diff/workspace-only.html',proof);
await writeFile('qa/static-manifest.json',JSON.stringify({
  sources:{vat:'3fbdf95fce45e59c2b922a9c5cdd19041fb5ccf3',approval:'a849e7dc7e69c098aabab1e5be6b544be0c573d1',newPeriod:'9e37543e3ca20d7009b02af8d78efb1fd7f02f3a',taskDeadlines:'5b583d8c634b92d818b6b4782cedd936530b0107',vatImportPreview:'f5d4758a7b8ae7acbf229d0348fada3e45a8db60'},
  settingsFingerprints, originals,namespace,newAssetsOnly:files,old,next,previewShellSHA256:sha(proof),liveCalls:0,
  guide:'Assets only. The proof HTML is not part of this overlay; unchanged production wrappers keep every legacy route on existing files.',
},null,2)+'\n');
console.log('Verified '+files.length+' namespaced files, '+files.reduce((n,r)=>n+r.bytes,0)+' bytes, no sourcemaps or output HTML.');
