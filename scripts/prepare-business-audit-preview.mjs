import assert from 'node:assert/strict';
import {cp,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';

const release=resolve('artifacts/business-audit-release');
const {asset,changedFiles}=JSON.parse(await readFile(join(release,'candidate.json'),'utf8'));
const directory=await mkdtemp(join(release,'preview-'));
await cp(join(release,'site'),directory,{recursive:true});

const liveApi='https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api';
const bundle=await readFile(join(directory,asset),'utf8');
assert(bundle.includes(liveApi),'Adresse de l’API du candidat introuvable.');
const previewBundle=bundle.replaceAll(liveApi,'')
 .replace(/Votre demande a bien [^"']+\./,'Demande simulée. Aucun message envoyé.');
assert(previewBundle.includes('Demande simulée. Aucun message envoyé.'),'Confirmation du formulaire introuvable.');
await writeFile(join(directory,asset),previewBundle);

for(const name of changedFiles){
 const file=join(directory,name);
 const document=await readFile(file,'utf8');
 await writeFile(file,document.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>'));
}

await writeFile(join(directory,'_worker.js'),`const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
export default {
 async fetch(request,env){
  const {pathname}=new URL(request.url);
  if(pathname==='/api/public/business-config'&&request.method==='GET'){
   return Response.json({intake:true,analytics:false,booking:null},{headers});
  }
  if(/^\\/api\\/public\\/business-intake\\/(?:pilot|checklist)$/.test(pathname)&&request.method==='POST'){
   const data=await request.json().catch(()=>null);
   if(typeof data?.email!=='string'||!/[\\w.+-]+@example\\.com$/i.test(data.email)||!data.id||data.trap){
    return Response.json({error:'Utilisez une adresse fictive en @example.com.'},{status:400,headers});
   }
   return Response.json({received:true,preview:true,...(pathname.endsWith('/checklist')?{download:'/modeles/checklist-passation.csv'}:{})},{status:202,headers});
  }
  if(pathname.startsWith('/api/'))return new Response('API indisponible sur cet aperçu.',{status:404,headers});
  if(/^\\/(?:connexion|inscription|espace|compte|demarrer|invitation|_account)(?:[/.]|$)/.test(pathname)){
   return new Response('Cet aperçu est réservé à la démonstration. Ouvrir /pilote pour tester le formulaire.',{status:404,headers});
  }
  const asset=await env.ASSETS.fetch(request);
  const isolated=new Response(asset.body,asset);
  isolated.headers.set('X-Robots-Tag','noindex, nofollow');
  if(isolated.headers.get('Content-Type')?.includes('text/html')){
   isolated.headers.set('Content-Security-Policy',"connect-src 'self'; form-action 'none'");
   if(pathname==='/pilote'||pathname.startsWith('/ressources/')){
    return new HTMLRewriter().on('body',{element(body){
     body.append('<aside aria-label="Mode de test" style="position:fixed;bottom:0;left:0;z-index:1000;margin:12px;padding:10px 14px;max-width:calc(100% - 24px);border:1px solid #d5dce7;border-radius:8px;background:#fff;color:#17233a;font:13px system-ui"><strong>Aperçu de test</strong> · Utilisez une adresse en @example.com. <a href="mailto:contact@tacivora.com">Contact par e-mail</a></aside>',{html:true});
    }}).transform(isolated);
   }
  }
  return isolated;
 }
};`);
await writeFile(join(directory,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log(directory);
