import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,cp,readdir} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
import {chromium} from 'playwright';

const base=resolve('artifacts/landing-sources-release/site');
const out=resolve('artifacts/auth-facade-release/site');
const proofDir=resolve('artifacts/auth-facade-release');
const target='brand/auth-glass-brett-sayles.jpg';
const source=await readFile('public/brand/auth-facade-luminous-blue-proposal.png');
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
let jpeg;
try{
 const page=await browser.newPage();
 const result=await page.evaluate(async data=>{
  const image=new Image();image.src=data;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  canvas.getContext('2d').drawImage(image,0,0);
  return {data:canvas.toDataURL('image/jpeg',.94).split(',')[1],width:canvas.width,height:canvas.height};
 },'data:image/png;base64,'+source.toString('base64'));
 assert.equal(result.width,1122);assert.equal(result.height,1402);
 jpeg=Buffer.from(result.data,'base64');
}finally{await browser.close()}
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
// Keep the established URL used by both account pages and the shared React component.
// This unversioned image is served with max-age=0, must-revalidate.
await cp(join(base,target),join(proofDir,'previous-auth-photo.jpg'));
await writeFile(join(out,target),jpeg);
await writeFile(join('public',target),jpeg);
let preserved=0;const changed=[];
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory()){await walk(f);continue}const rel=relative(base,f).replaceAll('\\','/');const same=(await readFile(f)).equals(await readFile(join(out,rel)));if(same)preserved++;else changed.push(rel)}}
await walk(base);assert.deepEqual(changed,[target]);
const report={baseline:base,out,changed,preservedBaselineFiles:preserved,allHtmlCssAndJavaScriptPreserved:true,sourcePngBytes:source.length,jpegBytes:jpeg.length,width:1122,height:1402,approvedImage:true};
await writeFile(join(proofDir,'preservation.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
