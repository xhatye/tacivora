import {cp,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
const base=resolve('artifacts/access-fix-release/site'),out=resolve('artifacts/discovery-marketing/site');
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
for(const name of ['brand-harmony.css','brand-harmony.js','landing-matrix.js','landing-value.js','landing-tour.js'])await cp('public/'+name,join(out,name));
let count=0;
for(const name of await readdir(out)){
 if(!name.endsWith('.html')||name.startsWith('_'))continue;
 const file=join(out,name);let html=await readFile(file,'utf8');
 html=html.replaceAll('landing-tour.js?v=access-fix-20261130','landing-tour.js?v=discovery-2').replace('</head>','<link rel="stylesheet" href="/brand-harmony.css?v=discovery-1"><script type="module" src="/brand-harmony.js?v=discovery-1"></script></head>');
 await writeFile(file,html);count++;
}
console.log(`Harmonized ${count} public pages; preserved previous workspace and landing features.`);
