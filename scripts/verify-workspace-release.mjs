import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const base=process.env.TACIVORA_TEST_ROOT||'https://www.tacivora.com';
const release=(process.env.TACIVORA_WORKSPACE_RELEASE||'artifacts/agent-workflow-release/site').replace(/\/$/,'')+'/';
const qa=process.env.TACIVORA_QA_DIR||'artifacts/agent-workflow-qa';
const files=[['/','index.html'],['/tarifs','tarifs.html'],['/securite','securite.html'],['/faq','faq.html'],
 ['/landing-scenes.css','landing-scenes.css'],['/landing-tour.js','landing-tour.js'],['/landing-tour.css','landing-tour.css']];
if(!process.argv.includes('--public-only'))files.push(['/demo/','_workspace.html'],['/espace','_workspace.html']);
const hash=value=>createHash('sha256').update(value).digest('hex');
const checks=await Promise.all(files.map(async([url,path])=>{
 const response=await fetch(base+url,{headers:{'Cache-Control':'no-cache'}});assert.equal(response.status,200,url);
 const actual=hash(Buffer.from(await response.arrayBuffer())),expected=hash(await readFile(release+path));
 assert.equal(actual,expected,url+' content differs from the verified release');return {url,sha256:actual};
}));
await mkdir(qa,{recursive:true});
await writeFile(qa+'/'+(process.argv.includes('--public-only')?'public-before':'release-live')+'.json',JSON.stringify({base,checkedAt:new Date().toISOString(),checks},null,2));
console.log(checks.length+' files verified against the release.');
