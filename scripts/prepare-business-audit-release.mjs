import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,readFile,writeFile,rm,unlink} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {publicCapabilities as facts} from '../shared/public-capabilities.mjs';

const base=resolve('artifacts/software-rollback-release/site');
const emailOnly=process.argv.includes('--email-only');
const intakePublic=process.argv.includes('--intake-public');
assert(!(emailOnly&&intakePublic),'Choisissez une seule variante de publication.');
const directory=emailOnly?'business-audit-public-release':intakePublic?'business-audit-intake-release':'business-audit-release';
const root=resolve('artifacts',directory);
const out=join(root,'site');
assert.equal(out,resolve('artifacts',directory,'site'));
await rm(out,{recursive:true,force:true});await mkdir(root,{recursive:true});await cp(base,out,{recursive:true});
const temp=join(root,'render.mjs');
const renderer=`
import {renderToStaticMarkup as render} from 'react-dom/server';
import PilotPage from './src/PilotPage';
import {BusinessGuide,AuditGuideLinks,ChecklistOffer} from './src/BusinessGuide';
import {auditGuides} from './src/business-guides';
export const pilot=render(<PilotPage/>);
export const links=render(<AuditGuideLinks/>);
export const checklist=render(<ChecklistOffer/>);
export const guides=auditGuides.map(guide=>({...guide,main:render(<BusinessGuide guide={guide}/>)}));
`;
await build({stdin:{contents:renderer,loader:'tsx',resolveDir:process.cwd()},outfile:temp,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic'});
const {pilot,links,checklist,guides}=await import(pathToFileURL(temp).href);await unlink(temp);
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const rootHtml=await readFile(join(base,'ressources.html'),'utf8');
const mainRe=/<main\b[^>]*>[\s\S]*?<\/main>/;
const mainInner=html=>html.replace(/^<main\b[^>]*>/,'').replace(/<\/main>$/,'');
const hero={title:'Quand un collaborateur part, ses dossiers restent sous contrôle.',description:'Tacivora aide votre cabinet à documenter les consignes de chaque client, à les faire relire, puis à suivre la reprise, portefeuille TVA compris.'};
const prepareLink='/pilote#preparer';
const emailMarkup=html=>emailOnly?html.replace(/<form\b[^>]*data-business-intake=[\s\S]*?<\/form>/g,'').replace(/(<p\b[^>]*data-business-contact="[^"]+") hidden=""/g,'$1'):html;
const leadPolicy='Le formulaire de préparation d’essai recueille l’adresse e-mail professionnelle, le nom du cabinet, la taille de l’équipe, sa situation, son échéance et le type d’essai demandé. Ces informations servent à répondre à la demande. Pour recevoir la checklist, seuls l’e-mail professionnel et le canal d’arrivée sont enregistrés. Les demandes sont conservées 90 jours dans une boîte réservée à l’exploitation. Vous pouvez exercer vos droits à contact@tacivora.com.';
const legacyLeadPolicy='Le formulaire de préparation d’essai compose un message dans la page, sans le sauvegarder ni le transmettre. Son lien ouvre votre messagerie ; vous décidez de l’envoi à notre adresse de contact. Les échanges reçus servent à répondre à votre demande.';
const businessPrivacy=intakePublic?'<section data-audit-business-privacy><h2>Demandes de pilote et de checklist</h2><p>'+leadPolicy+'</p></section>':'<section id="mesure-audience" data-audit-business-privacy><h2>Demandes commerciales et audience</h2><p>Lorsque ces services sont ouverts, les formulaires utilisent votre e-mail professionnel pour traiter votre demande de pilote ou de téléchargement. Les demandes sont conservées 90 jours. Les statistiques agrégées d’audience servent à mesurer les visites et les étapes de la démonstration. Elles sont conservées au maximum 12 mois. Elles ne déposent pas de cookie et n’enregistrent pas de profil de navigation. Votre préférence est conservée sur cet appareil. Les signaux de refus du navigateur sont pris en compte.</p><button class="text-button" type="button" data-audience-preference>Refuser la mesure d’audience</button><p role="status" data-audience-status></p></section>';
const optionsMarkup='<section class="pricing-comparison" data-audit-offers><h2>Un besoin ponctuel ou plusieurs cabinets ?</h2><p>Parlez-nous d’une passation ponctuelle ou de l’intégration d’un portefeuille après rapprochement.</p><a class="button" href="/pilote#preparer">Présenter votre projet</a></section>';
const statusMarkup='<section id="outils-en-preparation" class="pv-flow pv-container" data-audit-tools><h2>IA et connecteurs en préparation</h2><p>'+escape(facts.tools)+'</p><p><a href="/ressources/ia-et-relecture-en-cabinet">Voir le périmètre et les contrôles</a></p></section>';
const paths={};
const fileMap={'/':'index.html','/pilote':'pilote.html','/ressources':'ressources.html',...(!emailOnly&&{'/securite':'securite.html','/faq':'faq.html','/confidentialite':'confidentialite.html'}),...(!emailOnly&&!intakePublic&&{'/tarifs':'tarifs.html','/conditions-vente':'conditions-vente.html'})};
const markTax=html=>html.replace(/(149|299)(\s*(?:<!--\s*-->)?\s*)€(?! HT)/g,'$1$2€ HT');
const patchExact=(html,before,after)=>{assert(html.includes(before),before.slice(0,100));return html.replace(before,after)};
const sourceMap={};
for(const [path,file] of Object.entries(fileMap)){
 let html=await readFile(join(base,file),'utf8');const main=html.match(mainRe)?.[0];assert(main,file);
 let next=main;
 if(path==='/')next=patchExact(next,'Le logiciel de passation pour les cabinets comptables.',hero.title)
  .replace('Rassemblez les consignes, les sources et les actions à reprendre dans chaque dossier client.',hero.description)
  .replace('href="#fonctionnement">Voir le fonctionnement</a>','data-business-booking href="'+prepareLink+'">Demander un échange de 20 min</a>')
  .replace(/<section\b[^>]*aria-labelledby="pv-ai-title"[^>]*>[\s\S]*?<\/section>/,statusMarkup);
 if(path==='/pilote')next=emailMarkup(pilot);
 if(path==='/tarifs')next=markTax(next).replace(/<p>Après confirmation du premier paiement,[\s\S]*?<\/p>/,'<p>'+escape(facts.realAccess)+' <a href="'+prepareLink+'">Demander un pilote accompagné</a>.</p>').replace('</main>',optionsMarkup+'</main>');
 if(path==='/conditions-vente')next=markTax(next).replace('requiert un abonnement actif et l’acceptation de l’accord de traitement par un représentant habilité.','requiert les conditions de mise en service applicables et l’acceptation de l’accord de traitement par un représentant habilité. Tacivora confirme l’ouverture pour le cabinet.');
 if(path==='/securite')next=next.replace('Les imports partagés sont limités aux fichiers texte et Markdown de 1 Mo.',escape(facts.formats))
  .replace(/Gemma et la transcription s’exécutent sur Cloudflare Workers AI\.[^<]+?Les brouillons restent à relire/,escape(facts.tools)+' Les brouillons restent à relire')
  .replace('</main>','<p><a href="/ressources/continuite-et-export">Continuité et export</a> · <a href="/ressources/ia-et-relecture-en-cabinet">IA et relecture</a></p></main>');
 if(path==='/faq')next=next.replace(/Vous pouvez joindre un document téléchargé depuis[^<]+?La connexion directe aux comptes Microsoft, Pennylane et Gmail est encore à venir\./,escape(facts.connectors));
 if(path==='/ressources')next=next.replace('</main>',links+'</main>');
 if(path==='/confidentialite')next=(intakePublic?next.replace(legacyLeadPolicy,'Les demandes de pilote et de checklist sont décrites plus bas.'):next).replace('</main>',businessPrivacy+'</main>');
 assert.notEqual(next,main,file+' must change');
 sourceMap[path]=next;
 paths[file]=['/tarifs','/conditions-vente'].includes(path)?markTax(html.replace(main,next)):html.replace(main,next);
}
const checklistPath='ressources/checklist-passation-comptable.html';
let checklistHtml=await readFile(join(base,checklistPath),'utf8');
sourceMap['/ressources/checklist-passation-comptable']=checklistHtml.match(mainRe)[0].replace('</article>',emailMarkup(checklist)+'</article>');
paths[checklistPath]=checklistHtml.replace(mainRe,sourceMap['/ressources/checklist-passation-comptable']);
for(const g of guides){
 const url='https://www.tacivora.com/ressources/'+g.slug;
 sourceMap['/ressources/'+g.slug]=emailMarkup(g.main);
 paths['ressources/'+g.slug+'.html']=rootHtml.replace(mainRe,sourceMap['/ressources/'+g.slug])
  .replace(/<title>[^<]+<\/title>/,'<title>'+escape(g.title)+' | Tacivora</title>')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'')
  .replace(/<meta (?:name|property)="(?:description|og:description|og:title|og:url|twitter:description|twitter:title)"[^>]*>/g,'')
  .replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+url+'"><meta name="description" content="'+escape(g.intro)+'">')
  .replace('</head>','<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'Article',headline:g.title,description:g.intro,url,author:{'@type':'Organization',name:'Tacivora'}}).replaceAll('<','\\u003c')+'</script></head>');
}
const key=createHash('sha256').update(JSON.stringify(sourceMap)).update(await readFile('src/business-interactions.ts')).update(await readFile(new URL(import.meta.url))).digest('hex').slice(0,10);
const asset='business-audit-'+key+'.js';
const mainCode=`
${emailOnly?'':"import {installBusinessInteractions} from './src/business-interactions';"}
const pages=${JSON.stringify(sourceMap)};
const path=location.pathname.replace(/\\/$/,'')||'/';
const desired=pages[path];
const parsed=desired?new DOMParser().parseFromString(desired,'text/html').querySelector('main'):null;
let frame=0;
function mount(){
 frame=0;
 const main=document.querySelector('main');
 if(parsed&&main){
  if(path==='/'){
   for(const selector of ['#pv-hero-title','.pv-hero-copy > p']){
    const old=main.querySelector(selector),next=parsed.querySelector(selector);
    if(old&&next&&old.textContent!==next.textContent)old.textContent=next.textContent;
   }
   const guide=main.querySelector('.pv-hero-guide');
   if(guide&&(!guide.hasAttribute('data-business-booking')||guide.getAttribute('href')==='#fonctionnement')){
    guide.setAttribute('data-business-booking','');guide.href='/pilote#preparer';
    guide.textContent='Demander un échange de 20 min';
    document.dispatchEvent(new Event('tacivora:business-page'));
   }
   const old=main.querySelector('[aria-labelledby="pv-ai-title"]'),next=parsed.querySelector('[data-audit-tools]');
   if(old&&next)old.replaceWith(next.cloneNode(true));
  }else if(path==='/confidentialite'){
   if(${intakePublic})for(const p of main.querySelectorAll('p')){
    const previous=${JSON.stringify(legacyLeadPolicy)};
    if(p.textContent.startsWith(previous))p.textContent=p.textContent.replace(previous,'Les demandes de pilote et de checklist sont décrites plus bas.');
   }
   if(!main.querySelector('[data-audit-business-privacy]')){
    main.append(parsed.querySelector('[data-audit-business-privacy]').cloneNode(true));
    document.dispatchEvent(new Event('tacivora:business-page'));
   }
  }else if(!main.hasAttribute('data-business-page')&&!main.querySelector('[data-audit-first]')){
   main.className=parsed.className;
   main.replaceChildren(...Array.from(parsed.childNodes,node=>node.cloneNode(true)));
   main.firstElementChild?.setAttribute('data-audit-first','');
   document.dispatchEvent(new Event('tacivora:business-page'));
  }
 }
 if(!${emailOnly||intakePublic})for(const panel of document.querySelectorAll('.tc-banner > p,.tc-dialog .tc-category')){
  if(panel.matches('.tc-banner > p')&&panel.textContent.includes('ni outil de mesure')){
   panel.textContent='Tacivora utilise les mécanismes nécessaires à la connexion et au fonctionnement du service. Les statistiques d’audience, lorsqu’elles sont activées, fonctionnent sans cookie.';
  }
  if(panel.matches('.tc-category')&&panel.querySelector('h3')?.textContent==='Mesure d’audience'&&!panel.querySelector('a')){
   panel.querySelector('.tc-badge')?.replaceChildren('Sans cookie');
   const description=panel.querySelector('p');if(!description)continue;
   const link=document.createElement('a');link.href='/confidentialite#mesure-audience';link.textContent='Gérer votre choix dans la notice.';
   description.replaceChildren('Statistiques agrégées lorsqu’elles sont activées. ',link);
  }
 }
 if(path==='/decouvrir'&&document.querySelector('.pw-steps li:last-child[aria-current="step"]'))document.dispatchEvent(new Event('tacivora:demo-finished'));
}
${emailOnly?'':'installBusinessInteractions();'}
new MutationObserver(()=>{if(!frame)frame=requestAnimationFrame(mount)}).observe(document.body,{childList:true,characterData:true,subtree:true});
mount();
`;
await build({stdin:{contents:mainCode,resolveDir:process.cwd()},outfile:join(out,asset),bundle:true,format:'esm',minify:true,define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':JSON.stringify('https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api')}});
const script='<script type="module" src="/'+asset+'"></script>';
if(!emailOnly&&!intakePublic)for(const file of ['decouvrir.html','_workspace.html','demo/index.html'])paths[file]=await readFile(join(base,file),'utf8');
for(const [file,html] of Object.entries(paths)){await mkdir(resolve(out,file,'..'),{recursive:true});await writeFile(join(out,file),html.replace('</head>',script+'</head>'));}
const sitemap=await readFile(join(base,'sitemap.xml'),'utf8');
await writeFile(join(out,'sitemap.xml'),sitemap.replace('</urlset>',guides.map(g=>'  <url><loc>https://www.tacivora.com/ressources/'+g.slug+'</loc></url>\n').join('')+'</urlset>'));
if(emailOnly||intakePublic){
 const active=JSON.parse(await readFile('artifacts/ACTIVE_SOFTWARE_RELEASE.json','utf8'));
 const candidate=JSON.parse(await readFile('artifacts/software-rollback-release/release.json','utf8'));
 for(const name of candidate.privateFiles){
  const file=join(out,name);
  const html=(await readFile(file,'utf8')).replaceAll(candidate.key,active.key);
  for(const [,assetPath] of html.matchAll(/(?:href|src)="\/(assets\/[^"]+)"/g))await readFile(join(out,assetPath));
  await writeFile(file,html);
 }
}
if(!emailOnly){
 await mkdir(join(out,'modeles'),{recursive:true});
 await cp('public/modeles/checklist-passation.csv',join(out,'modeles/checklist-passation.csv'));
}
await writeFile(join(root,'candidate.json'),JSON.stringify({key,asset,changedFiles:Object.keys(paths),guides:guides.map(g=>g.slug)},null,2));
console.log(JSON.stringify({key,asset,pages:Object.keys(paths).length,guides:guides.length}));
