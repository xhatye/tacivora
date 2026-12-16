// Build the public HTML from the same React components used by visitors.
// No browser, credentials, API calls or private cabinet data are used here.
import {build} from 'esbuild';
import {readFile,writeFile,mkdir,unlink} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {PUBLIC_CONTACT,PUBLIC_SOCIALS} from '../src/public-information.ts';
const origin='https://www.tacivora.com',dir=path.resolve(process.env.TACIVORA_BUILD_DIR||'dist');
const temporary=path.join(dir,'.seo-render.mjs');
await build({entryPoints:['src/seo-entry.tsx'],outfile:temporary,bundle:true,platform:'node',format:'esm',packages:'external',loader:{'.css':'empty'},jsx:'automatic',define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':JSON.stringify(process.env.VITE_TACIVORA_EDGE_URL||'')}});
try{
 const {renderPublic,guides,auditGuides}=await import(pathToFileURL(temporary).href);
 const pages=[
  {path:'/',title:'Tacivora — Logiciel de passation pour cabinets comptables',description:'Logiciel de passation pour cabinets comptables : documentez les dossiers, faites valider les fiches et recherchez les consignes avec leurs sources. Démo sans compte.'},
  {path:'/tarifs',title:'Tarifs du logiciel de passation comptable | Tacivora',description:'Comparez les abonnements Tacivora à 149 € et 299 € par mois et par cabinet. Retrouvez les utilisateurs, passations et dossiers inclus.'},
  {path:'/securite',title:'Sécurité et accès aux dossiers du cabinet | Tacivora',description:'Comprenez les protections de Tacivora : comptes vérifiés, accès par dossier, validation humaine, sources et export des données du cabinet.'},
  {path:'/aide',title:'Centre d’aide Tacivora | Passations, reprise TVA et accès',description:'Trouvez les étapes pour préparer une passation, reprendre un portefeuille TVA, inviter vos collègues et gérer l’accès aux dossiers dans Tacivora.'},
  {path:'/faq',title:'Questions fréquentes | Tacivora',description:'Réponses aux questions sur la démonstration, les passations, l’import Excel, la recherche sourcée et les accès au cabinet.'},
  {path:'/contact',title:'Contact et assistance | Tacivora',description:'Contactez Tacivora pour découvrir le logiciel de passation, préparer un essai en équipe ou poser une question sur vos données.'},
  {path:'/pilote',title:'Préparer un essai en équipe au cabinet | Tacivora',description:'Préparez un essai Tacivora de 14 jours sur des dossiers fictifs : une passation, jusqu’à trois dossiers et un bilan avec votre équipe.'},
  {path:'/ressources',title:'Guides de passation en cabinet comptable | Tacivora',description:'Guides pratiques et checklist pour transmettre un dossier comptable, préparer une absence et accompagner la reprise par un nouveau collaborateur.'},
  ...guides.map(g=>({path:'/ressources/'+g.slug,title:g.title+' | Tacivora',description:g.description,guide:g})),
  ...auditGuides.map(g=>({path:'/ressources/'+g.slug,title:g.title+' | Tacivora',description:g.intro,guide:g})),
  {path:'/confidentialite',title:'Confidentialité et traitement des données | Tacivora',description:'Les informations relatives aux données, aux prestataires et au stockage de Tacivora.',noindex:true},
  {path:'/accord-traitement',title:'Accord de traitement des données du cabinet | Tacivora',description:'Périmètre documentaire, confidentialité, prestataires et acceptation de l’accord de traitement Tacivora.',noindex:true},
  {path:'/conditions-vente',title:'Conditions générales de vente | Tacivora',description:'Conditions des abonnements professionnels Tacivora.',noindex:true},
  {path:'/mentions-legales',title:'Mentions légales | Tacivora',description:'Informations sur l’éditeur, la publication et l’hébergement du site Tacivora.',noindex:true},
  {path:'/decouvrir',title:'Essayer une passation guidée | Tacivora',description:'Suivez un exemple de passation sur un dossier fictif.',noindex:true},
 ];
 const template=await readFile(path.join(dir,'index.html'),'utf8');
 const manifest=JSON.parse(await readFile(path.join(dir,'.vite/manifest.json'),'utf8'));
 const css=new Set();
 const visited=new Set();
 function collect(key){if(visited.has(key))return;visited.add(key);const m=manifest[key];if(!m)return;for(const f of m.css||[])css.add(f);for(const k of m.imports||[])collect(k)}
 collect('src/PublicApp.tsx');
 const sharedStyles=[...css].filter(f=>!template.includes('/'+f)).map(f=>`<link rel="stylesheet" crossorigin href="/${f}">`).join('');
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const org={'@type':'Organization','@id':origin+'/#organization',name:'Tacivora',url:origin+'/',logo:origin+'/brand/tacivora-symbol.svg',email:PUBLIC_CONTACT,sameAs:PUBLIC_SOCIALS.map(({url})=>url)};
 const website={'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Tacivora',inLanguage:'fr-FR',publisher:{'@id':org['@id']}};
 function pageHead(p){
  const url=origin+p.path;
  const graph=[org,website,{'@type':p.guide?'Article':p.path==='/ressources'?'CollectionPage':'WebPage','@id':url+'#page',url,name:p.title,description:p.description,inLanguage:'fr-FR',isPartOf:{'@id':website['@id']},...(p.guide?{headline:p.guide.title,author:{'@id':org['@id']},publisher:{'@id':org['@id']}}:{})}];
  if(p.path!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Accueil',item:origin+'/'},...(p.guide?[{'@type':'ListItem',position:2,name:'Ressources',item:origin+'/ressources'}]:[]),{'@type':'ListItem',position:p.guide?3:2,name:p.guide?.title||p.title.split(' | ')[0],item:url}]});
  if(p.path==='/')graph.push({'@type':'SoftwareApplication',name:'Tacivora',applicationCategory:'BusinessApplication',operatingSystem:'Web',url:origin+'/',description:p.description,inLanguage:'fr-FR',publisher:{'@id':org['@id']}});
  return `<meta name="description" content="${escape(p.description)}"><meta name="robots" content="${p.noindex?'noindex,follow':'index,follow,max-image-preview:large'}"><link rel="canonical" href="${url}"><meta property="og:type" content="${p.guide?'article':'website'}"><meta property="og:site_name" content="Tacivora"><meta property="og:locale" content="fr_FR"><meta property="og:title" content="${escape(p.title)}"><meta property="og:description" content="${escape(p.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/brand/social-card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Tacivora, logiciel de passation pour cabinets comptables"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(p.title)}"><meta name="twitter:description" content="${escape(p.description)}"><meta name="twitter:image" content="${origin}/brand/social-card.png"><meta name="twitter:image:alt" content="Tacivora, logiciel de passation pour cabinets comptables"><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>`;
 }
 function shell(p,body,styles=''){
  return template.replace(/<title>[^<]*<\/title>/,'<title>'+escape(p.title)+'</title>').replace(/<meta name="description"[^>]*>/,'').replace(/<meta name="robots"[^>]*>/,'').replace('</head>',pageHead(p)+styles+'</head>').replace('<div id="root"></div>','<div id="root">'+body+'</div>');
 }
 for(const p of pages){
  globalThis.window={location:{pathname:p.path,search:'',hash:''}};
  const body=renderPublic();
  const file=p.path==='/'?path.join(dir,'index.html'):path.join(dir,p.path.slice(1),'index.html');
  const styles=p.path==='/'?'<link rel="preload" href="/fonts/Tacivora-Editorial.woff2" as="font" type="font/woff2" crossorigin>'+sharedStyles:sharedStyles;
  await mkdir(path.dirname(file),{recursive:true});await writeFile(file,shell(p,body,styles));
 }
 // Account routes keep their lightweight, non-indexable client shell.
 for(const slug of ['demo','connexion','inscription','demarrer','espace','compte','invitation']){
  const p={path:'/'+slug,title:slug==='demo'?'Démo du logiciel de passation | Tacivora':'Accès au cabinet | Tacivora',
   description:slug==='demo'?'Découvrez les passations, les consignes et la reprise TVA dans un cabinet fictif. Démonstration gratuite, sans compte.':'Connectez-vous à votre espace Tacivora.',noindex:true};
  await mkdir(path.join(dir,slug),{recursive:true});await writeFile(path.join(dir,slug,'index.html'),shell(p,''));
 }
 const missing={path:'/404',title:'Page introuvable | Tacivora',description:'Cette page n’existe pas. Retrouvez Tacivora et ses guides de passation.',noindex:true};
 globalThis.window={location:{pathname:'/404',search:'',hash:''}};
 await writeFile(path.join(dir,'404.html'),shell(missing,renderPublic(),sharedStyles));
 await writeFile(path.join(dir,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.filter(p=>!p.noindex).map(p=>'  <url><loc>'+origin+p.path+'</loc></url>').join('\n')+'\n</urlset>\n');
 await writeFile(path.join(dir,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: '+origin+'/sitemap.xml\n');
 await mkdir('artifacts',{recursive:true});
 await writeFile('artifacts/seo-pages.json',JSON.stringify(pages.map(({guide,...p})=>p),null,2));
 console.log(`SEO: ${pages.filter(p=>!p.noindex).length} public pages rendered; sitemap, robots, metadata and 404 generated.`);
}finally{delete globalThis.window;await unlink(temporary)}
