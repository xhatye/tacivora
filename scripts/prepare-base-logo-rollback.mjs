import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
// Exact complete production baseline before both the blue palette and reference redesign.
const baseline=resolve('artifacts/onboarding-simple-release/site');
const output=resolve('artifacts/base-logo-rollback-release/site');
const logo='brand/tacivora-symbol.svg';
assert.notEqual(baseline,output);
await mkdir(output,{recursive:true});await cp(baseline,output,{recursive:true});
await cp('public/brand/tacivora-mark-blue.svg',join(output,logo));
const files=async dir=>{let result=[];for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);result.push(...e.isDirectory()?await files(f):[f])}return result};
const baseFiles=await files(baseline),outFiles=await files(output);
assert.deepEqual(outFiles.map(f=>relative(output,f)).sort(),baseFiles.map(f=>relative(baseline,f)).sort());
const hash=b=>createHash('sha256').update(b).digest('hex');let preserved=0;
for(const file of baseFiles){const name=relative(baseline,file);if(name.replaceAll('\\','/')===logo)continue;assert.equal(hash(await readFile(file)),hash(await readFile(join(output,name))),name);preserved++}
const index=await readFile(join(output,'index.html'),'utf8');assert.ok(!/landing-(blue|reference)\.css/.test(index));
assert.ok(!(await readFile(join(output,'landing-tour.js'),'utf8')).includes('installReferenceLanding'));
if(process.argv.includes('--restore-source')){
 for(const name of ['landing-tour.js','landing-value.js','landing-matrix.js'])await cp(join(baseline,name),join('public',name));
 await cp('public/brand/tacivora-mark-blue.svg',join('public',logo));
 const source=await readFile('index.html','utf8');await writeFile('index.html',source.replace(/<link[^>]*href=["']\/landing-(?:blue|reference)\.css[^>]*>/g,''));
}
await writeFile('artifacts/base-logo-rollback-release/checks.json',JSON.stringify({baseline,output,preservedBaselineFiles:preserved,onlyChangedFile:logo,sourceRestored:process.argv.includes('--restore-source')},null,2));
console.log(JSON.stringify({preservedBaselineFiles:preserved,onlyChangedFile:logo}));
