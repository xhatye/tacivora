import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir,unlink} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';

const preview=resolve('artifacts/landing-sources-preview/site');
const baseline=resolve('artifacts/pricing-distinction-release/site');
const out=resolve('artifacts/landing-sources-release/site');
await mkdir(out,{recursive:true});
await cp(preview,out,{recursive:true});
// The unapproved login visual is a separate proposal, outside this release.
await unlink(join(out,'brand/auth-blue-proposal.webp'));
const original=await readFile(join(baseline,'index.html'),'utf8');
let html=await readFile(join(preview,'index.html'),'utf8');
const robots=original.match(/<meta\b[^>]*name=["']robots["'][^>]*>/gi)||[];
html=html.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi,'');
if(robots.length)html=html.replace('</head>',robots.join('')+'</head>');
assert.ok(!/noindex/i.test(html));
assert.ok(html.includes('/landing-sources.js?v=sources-1'));
const expectedBody=original.split('</head>')[1].replace('/landing-tour.js?v=grain-1','/landing-sources.js?v=sources-1');
assert.ok(html.split('</head>')[1]===expectedBody,'homepage body preserved except approved installer entry');
await writeFile(join(out,'index.html'),html);
let preserved=0;
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory()){await walk(f);continue}const rel=relative(baseline,f);if(rel==='index.html')continue;assert.ok((await readFile(f)).equals(await readFile(join(out,rel))),rel);preserved++}}
await walk(baseline);
const proof={baseline,approvedPreview:preview,changed:['index.html'],added:['landing-steps.js','landing-steps.css','landing-sources.js','landing-sources.css'],preservedBaselineFiles:preserved,allApplicationAndAuthFilesPreserved:true,previewNoindexRemoved:true,unapprovedAuthImageExcluded:true};
await writeFile('artifacts/landing-sources-release/preservation.json',JSON.stringify(proof,null,2));
console.log(JSON.stringify({out,...proof}));
