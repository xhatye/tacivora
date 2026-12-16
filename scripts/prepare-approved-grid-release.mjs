import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';

const base=resolve('artifacts/luminous-sync/site'),out=resolve('artifacts/approved-grid-release/site');
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
const files=['landing-start.js','landing-start.css'];
for(const name of files)await cp(join('public',name),join(out,name));
const css=await readFile('src/privacy-protection.css','utf8');
await writeFile(join(out,'privacy-protection.css'),css);
const version=createHash('sha256').update(css).update(await readFile('public/landing-start.js')).update(await readFile('public/landing-start.css')).digest('hex').slice(0,10);
let html=await readFile(join(base,'index.html'),'utf8');
assert.equal(html.split('/landing-sources.js?v=sources-1').length,2);
assert.ok(!html.includes('/landing-start.js'));
html=html.replace('/landing-sources.js?v=sources-1','/landing-start.js?v='+version).replace('</head>',`<link rel="stylesheet" href="/landing-start.css?v=${version}"></head>`);
assert.ok(!html.includes('noindex,nofollow'),'production remains indexable');
await writeFile(join(out,'index.html'),html);
const changed=[],preserved=[];
async function walk(dir,rel=''){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const name=join(rel,entry.name);if(entry.isDirectory()){await walk(join(dir,entry.name),name);continue;}
  if(name.endsWith('.html')){const path=join(out,name),s=await readFile(path,'utf8');await writeFile(path,s.replace(/\/privacy-protection\.css\?v=[^"\s]+/g,'/privacy-protection.css?v='+version));}
  const a=await readFile(join(base,name)),b=await readFile(join(out,name));(a.equals(b)?preserved:changed).push(name);
 }
}
await walk(base);
await writeFile('artifacts/approved-grid-release/preservation.json',JSON.stringify({baseline:base,version,preserved:preserved.length,changed,added:files,approvedPreview:'e4a85adc',productionAuthorized:true},null,2));
console.log(JSON.stringify({out,version,preserved:preserved.length,changed:changed.length,added:files}));
