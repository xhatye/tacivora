import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const base=resolve('artifacts/approved-grid-release/site'),out=resolve('artifacts/ending-cta-release/site');
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
const version=createHash('sha256');
for(const name of ['landing-start.js','landing-start.css']){const data=await readFile(join('public',name));version.update(data);await writeFile(join(out,name),data);}
const key=version.digest('hex').slice(0,10);
let html=await readFile(join(base,'index.html'),'utf8');
for(const ext of ['js','css']){const pattern=new RegExp(`/landing-start\\.${ext}\\?v=[^"\\s]+`,'g');assert.equal([...html.matchAll(pattern)].length,1);html=html.replace(pattern,`/landing-start.${ext}?v=${key}`);}
await writeFile(join(out,'index.html'),html);
let preserved=0;const changed=[];
async function check(dir,rel=''){for(const entry of await readdir(dir,{withFileTypes:true})){const name=join(rel,entry.name);if(entry.isDirectory()){await check(join(dir,entry.name),name);continue;}const a=await readFile(join(base,name)),b=await readFile(join(out,name));if(a.equals(b))preserved++;else changed.push(name);}}
await check(base);assert.deepEqual([...changed].sort(),['index.html','landing-start.css','landing-start.js']);
await writeFile('artifacts/ending-cta-release/preservation.json',JSON.stringify({baseline:base,key,preserved,changed},null,2));
console.log(JSON.stringify({out,key,preserved,changed}));
