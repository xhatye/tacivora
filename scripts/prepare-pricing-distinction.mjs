import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
const base=resolve('artifacts/secondary-theme-release/site'),out=resolve('artifacts/pricing-distinction-release/site');
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
for(const name of ['public-theme.css','brand/offer-essentiel.svg','brand/offer-equipe.svg'])await cp(join('public',name),join(out,name));
const changed=[];let preserved=0;
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory()){await walk(f);continue}
 const name=relative(base,f).replaceAll('\\','/'),old=await readFile(f);let bytes=old;
 if(name.endsWith('.html')){bytes=Buffer.from(old.toString().replaceAll('/public-theme.css?v=secondary-1','/public-theme.css?v=pricing-2'));await writeFile(join(out,name),bytes);assert.equal(old.toString().split('</head>')[1],bytes.toString().split('</head>')[1],name+' body')}
 if(name==='public-theme.css'||!old.equals(bytes))changed.push(name);else{assert.ok(old.equals(await readFile(join(out,name))),name);preserved++}
}}
await walk(base);
await writeFile('index.html',(await readFile('index.html','utf8')).replaceAll('/public-theme.css?v=secondary-1','/public-theme.css?v=pricing-2'));
await writeFile('artifacts/pricing-distinction-release/checks.json',JSON.stringify({baseline:base,preservedBaselineFiles:preserved,changed,added:['brand/offer-essentiel.svg','brand/offer-equipe.svg'],allHtmlBodiesAndScriptsPreserved:true},null,2));
console.log(JSON.stringify({out,preservedBaselineFiles:preserved,changed:changed.length}));
