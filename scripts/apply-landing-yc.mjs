import {readFile,writeFile,copyFile,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {copy,trustHTML} from '../marketing/landing-yc-v1.mjs';
const output=resolve(process.argv[2]||'artifacts/staging-release/site');
const baseline=resolve('site-baseline');
const htmlPath=join(output,'index.html');
let html=await readFile(htmlPath,'utf8');
if(html!==await readFile(join(baseline,'index.html'),'utf8'))throw Error('Homepage differs from immutable baseline before overlay');
let tour=await readFile(join(output,'landing-tour.js'),'utf8');
if(tour!==await readFile(join(baseline,'landing-tour.js'),'utf8'))throw Error('Tour differs from immutable baseline before overlay');
function once(text,old,next){const i=text.indexOf(old);if(i<0||text.indexOf(old,i+old.length)>=0)throw Error('Landing baseline marker missing or ambiguous: '+old.slice(0,90));return text.slice(0,i)+next+text.slice(i+old.length);}
html=once(html,'<h1 id="pv-hero-title">Le logiciel de passation pour les cabinets comptables.</h1><p>Rassemblez les consignes, les sources et les actions à reprendre dans chaque dossier client.</p>','<p class="yc-category">'+copy.category+'</p><h1 id="pv-hero-title">'+copy.title+'</h1><p>'+copy.description+'</p>');
html=once(html,'href="/demo">Ouvrir la démo <svg','href="/demo">'+copy.cta+' <svg');
html=once(html,'Voir le fonctionnement</a></div></div><figure','Voir le fonctionnement</a></div><p class="yc-demo-note">'+copy.note+'</p></div><figure');
html=once(html,'</figure></div></section><section class="pv-flow','</figure></div></section>'+trustHTML+'<section class="pv-flow');
html=once(html,'href="/demo">Ouvrir la démonstration</a>','href="/demo">'+copy.cta+'</a>');
html=once(html,'</head>','<link rel="stylesheet" href="/landing-yc-v1.css"></head>');
html=once(html,'/landing-tour.js?v=product-suite-1','/landing-tour-yc-v1.js');
tour=once(tour,"import {installLandingValue} from './landing-value.js?v=product-suite-1';","import {installLandingValue} from './landing-value.js?v=product-suite-1';\nimport {installYC,processCards as ycProcessCards} from './landing-yc-v1.mjs';");
tour=once(tour,'const cards = processCards();','const cards = ycProcessCards();');
tour=once(tour,'  select(0);\n  sync();','  const disposeYC=installYC(process.closest(\'.pv-home\'),process,cards,tour);\n  select(0);\n  sync();');
tour=once(tour,'    delete process.dataset.storyEnhanced;','    disposeYC();\n    delete process.dataset.storyEnhanced;');
for(const n of ['landing-tour-yc-v1.js','landing-yc-v1.mjs','landing-yc-v1.css']){try{await stat(join(output,n));throw Error('Unexpected overlay collision: '+n)}catch(e){if(e.code!=='ENOENT')throw e}}
await writeFile(htmlPath,html);
await writeFile(join(output,'landing-tour-yc-v1.js'),tour);
await copyFile('marketing/landing-yc-v1.mjs',join(output,'landing-yc-v1.mjs'));
await copyFile('marketing/landing-yc-v1.css',join(output,'landing-yc-v1.css'));
console.log('Landing YC overlay applied: homepage + 3 versioned assets; original baseline unchanged.');
