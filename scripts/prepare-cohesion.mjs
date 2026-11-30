import {cp,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
const base=resolve('artifacts/discovery-release/site'),out=resolve('artifacts/cohesion-release/site');
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
let value=await readFile('public/landing-value.js','utf8');
if(!value.includes('lv-evidence-canvas')){
 const start=value.indexOf(' <div class="lv-stage"'),end=value.indexOf(' <div class="lv-bottom-line"',start);
 if(start<0||end<0)throw Error('Connector section not found');
 value=value.slice(0,start)+` <div class="lv-stage" id="lv-demo-panel" role="tabpanel" aria-labelledby="lv-tab-0"><div class="lv-scene-copy"><span class="lv-wall-label">LE CONTEXTE DU DOSSIER</span><h3 data-scene-title></h3><p data-scene-copy></p><div class="lv-connector-benefits"><p><b>01</b>Rapprochez une procédure et le dernier échange.</p><p><b>02</b>Repérez ce qui doit encore être confirmé.</p><p><b>03</b>Retrouvez les passages avant d’agir.</p></div><div class="lv-source-wall"><span class="lv-wall-label">VOS SOURCES CONNECTÉES</span><span class="lv-sr-only">SharePoint, OneDrive, Gmail, Pennylane, Google Drive et Outlook.</span>\${logoRows()}</div><a class="lv-demo-link" href="/demo">Explorer la démo</a></div><div class="lv-evidence-canvas"><header><span>Atelier Lumière</span><span>Sources rapprochées</span></header><div class="lv-evidence-question"><span>LA QUESTION À VÉRIFIER</span><h4 data-scene-question></h4></div><div class="lv-demo-answer" data-scene-body></div><button type="button" class="lv-source-button" aria-expanded="false">\${icon('file')}<span><strong data-scene-source></strong><small data-scene-meta></small></span><span class="lv-source-open">Consulter</span></button><div class="lv-source-excerpt" hidden></div></div></div>
`+value.slice(end);
 value=value.replace('Interrogez vos documents<br><span>et vos e-mails.</span>','Vos sources se complètent.<br><span>Vos décisions aussi.</span>').replace('Un document ici. Un échange là-bas.<br> Retrouvez ce qu’ils disent sur votre dossier.','La procédure dans SharePoint. Le dernier échange dans Gmail.<br> Rapprochez les informations et gardez les passages qui les expliquent.').replace('Explorer les sources dans le chat','Explorer les sources du dossier');
}
value=value.replaceAll('discovery-2','cohesion-1');await writeFile('public/landing-value.js',value);
let tour=await readFile('public/landing-tour.js','utf8');tour=tour.replaceAll('discovery-2','cohesion-1');await writeFile('public/landing-tour.js',tour);
for(const name of ['landing-value.js','landing-tour.js','landing-cohesion.css'])await cp('public/'+name,join(out,name));
for(const name of await readdir(out)){
 if(!name.endsWith('.html')||name.startsWith('_'))continue;
 const file=join(out,name);let html=await readFile(file,'utf8');
 html=html.replace(/<script type="module" src="\/brand-harmony\.js[^" ]*"><\/script>/g,'').replaceAll('landing-tour.js?v=discovery-2','landing-tour.js?v=cohesion-1').replace('</head>','<link rel="stylesheet" href="/landing-cohesion.css?v=cohesion-1"></head>');
 await writeFile(file,html);
}
console.log('Prepared cohesive public pages. Existing software, photographs, videos and screenshots preserved.');
