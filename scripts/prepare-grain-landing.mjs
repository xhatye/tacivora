import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
const base=resolve('artifacts/base-logo-rollback-release/site'),out=resolve('artifacts/grain-landing-release/site');assert.notEqual(base,out);
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
for(const name of ['landing-tour.js','landing-grain.css','product/atelier-lumiere-mobile-light.png'])await cp(join('public',name),join(out,name));
const file=join(out,'index.html');let html=await readFile(file,'utf8');html=html.replace('</head>','<link rel="stylesheet" href="/landing-grain.css?v=grain-1"></head>');html=html.replace('/landing-tour.js?v=product-suite-1','/landing-tour.js?v=grain-1');await writeFile(file,html);
// Reconcile the editable source entry without rebuilding the divergent marketing source.
let source=await readFile('index.html','utf8');if(!source.includes('/landing-grain.css'))source=source.replace('</head>','<link rel="stylesheet" href="/landing-grain.css?v=grain-1"></head>');await writeFile('index.html',source);
const hash=b=>createHash('sha256').update(b).digest('hex');let preserved=0;
async function compare(dir){for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory())await compare(f);else{const name=relative(base,f).replaceAll('\\','/');if(['index.html','landing-tour.js'].includes(name))continue;assert.equal(hash(await readFile(f)),hash(await readFile(join(out,name))),name);preserved++}}}
await compare(base);await writeFile('artifacts/grain-landing-release/checks.json',JSON.stringify({baseline:base,preservedBaselineFiles:preserved,changed:['index.html','landing-tour.js'],added:['landing-grain.css','product/atelier-lumiere-mobile-light.png']},null,2));console.log(JSON.stringify({preservedBaselineFiles:preserved,output:out}));
