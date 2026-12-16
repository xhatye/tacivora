import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdtemp,readdir,readFile,writeFile,unlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const root=resolve('artifacts/business-audit-intake-release');
const out=await mkdtemp(join(root,'pricing-'));
await cp(join(root,'site'),out,{recursive:true});
const renderer=join(root,'pricing-render.mjs');
await build({
 stdin:{contents:`import {renderToStaticMarkup} from 'react-dom/server';
 import AuditPricingOffers from './src/AuditPricingOffers';
 import AuditPricingComparison from './src/AuditPricingComparison';
 export default renderToStaticMarkup(<><AuditPricingOffers/><AuditPricingComparison/></>);`,
 loader:'tsx',resolveDir:process.cwd()},jsx:'automatic',outfile:renderer,format:'esm',platform:'node',bundle:true,packages:'external',
});
const markup=(await import(pathToFileURL(renderer).href)).default;
await unlink(renderer);
const css=await readFile('src/audit-pricing.css','utf8');
const file=join(out,'tarifs.html');
let html=await readFile(file,'utf8');
const legacyStart=html.indexOf('<section id="offres"');
const legacyEnd=html.indexOf('<section class="pricing-faq"',legacyStart);
assert(legacyStart>=0&&legacyEnd>legacyStart,'Abonnements actuels introuvables dans la version de référence.');
const layout=markup;
const key=createHash('sha256').update(layout).update(css).update(await readFile(new URL(import.meta.url))).digest('hex').slice(0,10);
const asset=`pricing-offers-${key}.js`;
const style=`pricing-offers-${key}.css`;
const intro='Formules pour les cabinets comptables.';
const script=`const template=document.createElement('template');template.innerHTML=${JSON.stringify(layout)};
function render(){
 const main=document.querySelector('main.pricing-page');
 if(!main)return;
 if(!main.querySelector('[data-audit-pricing]')){
  const current=main.querySelector('#offres');
  if(current)current.before(template.content.cloneNode(true));
 }
 if(main.querySelector('[data-audit-pricing]'))for(const old of main.querySelectorAll(':scope > :is(#offres,.pricing-after-offers,#comparer):not([data-audit-pricing],[data-audit-comparison])')){
  old.setAttribute('data-obsolete-pricing','');
  old.removeAttribute('id');
 }
 const description=main.querySelector('.pricing-intro > p');
 if(description&&description.textContent!==${JSON.stringify(intro)})description.textContent=${JSON.stringify(intro)};
}
new MutationObserver(render).observe(document.body,{subtree:true,childList:true});
render();`;
await writeFile(join(out,asset),script);
await writeFile(join(out,style),css);
html=(html.slice(0,legacyStart)+layout+html.slice(legacyEnd))
 .replace('Abonnements mensuels pour les cabinets comptables.',intro)
 .replace('</head>',`<link rel="stylesheet" href="/${style}"><script type="module" src="/${asset}"></script></head>`);
await writeFile(file,html);

// Keep the recorded Stripe plan ID and previous return URLs while adding the Cabinet alias.
const software=JSON.parse(await readFile('artifacts/ACTIVE_SOFTWARE_RELEASE.json','utf8'));
const previousSuffix=`-rollback-${software.key}.js`;
const assets=join(out,'assets');
const modules=(await readdir(assets)).filter(name=>name.endsWith(previousSuffix));
const account=modules.find(name=>name.startsWith('AccountApp-'));
assert(account,'Module d’inscription actif introuvable.');
let accountSource=await readFile(join(assets,account),'utf8');
function patch(before,after){
 assert.equal(accountSource.split(before).length,2,before);
 accountSource=accountSource.replace(before,after);
}
patch('id:"essentiel",title:"Essentiel",price:149','id:"essentiel",title:"Cabinet",price:149');
patch('function Na(t){return Ms.find(n=>n.id===t)}','function Na(t){return Ms.find(n=>n.id===(t==="cabinet"?"essentiel":t))}');
patch('u?"offre-"+u.id:', 'u?"offre-"+(u.id==="essentiel"?"cabinet":u.id):');
patch('window.location.replace("/inscription?retour=offre-"+u.id)','window.location.replace("/inscription/?retour=offre-"+(u.id==="essentiel"?"cabinet":u.id))');
patch('className:"purchase-chosen",children:[e.jsx("h2",{children:j.name})','className:"purchase-chosen",children:[e.jsx("h2",{children:j.name==="Essentiel"?"Cabinet":j.name})');
patch('className:"panel",children:[e.jsx("h3",{children:g.name})','className:"panel",children:[e.jsx("h3",{children:g.name==="Essentiel"?"Cabinet":g.name})');
const accountKey=createHash('sha256').update(accountSource).digest('hex').slice(0,10);
const names=modules.map(name=>[name,name.replace(previousSuffix,`-offer-${accountKey}.js`)]);
const rewrite=input=>names.reduce((text,[from,to])=>text.replaceAll(from,to),input);
for(const [from,to] of names){
 const source=from===account?accountSource:await readFile(join(assets,from),'utf8');
 await writeFile(join(assets,to),rewrite(source));
}
const original=JSON.parse(await readFile('artifacts/software-rollback-release/release.json','utf8'));
for(const name of original.privateFiles){
 const page=join(out,name);
 const originalHtml=await readFile(page,'utf8');
 await writeFile(page,rewrite(originalHtml));
}
console.log(out);
