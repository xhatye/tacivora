import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
// Copy the complete current release: do not rebuild or replace workspace/account bundles.
const baseline=resolve(process.env.TACIVORA_LANDING_BASELINE||'artifacts/onboarding-simple-release/site');
const out=resolve('artifacts/blue-landing-release/site');
if(baseline===out)throw Error('Release must differ from baseline');
await mkdir(out,{recursive:true});
await cp(baseline,out,{recursive:true});
await cp('public/landing-blue.css',join(out,'landing-blue.css'));
const file=join(out,'index.html');
let html=await readFile(file,'utf8');
html=html.replace(/<link[^>]*href="\/landing-blue\.css[^\"]*"[^>]*>/g,'');
html=html.replace('</head>','<link rel="stylesheet" href="/landing-blue.css?v=blue-1"></head>');
await writeFile(file,html);
console.log('Prepared homepage palette; other release files preserved.');
