import {createHash} from 'node:crypto';
import {copyFile,lstat,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {dirname,join,relative,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {build} from 'vite';

const out=resolve('release-review-dist');
try{await lstat(out);throw new Error('Review output already exists. Build in a fresh checkout.')}catch(e){if(e.code!=='ENOENT')throw e}
const run=(args,options={})=>{
 const result=spawnSync(process.execPath,args,{stdio:'inherit',...options});
 if(result.status!==0)throw new Error(`Build step failed: ${args[0]}`);
};
const environment={...process.env,TACIVORA_BUILD_DIR:out,VITE_TACIVORA_EDGE_URL:'',VITE_CLERK_PUBLISHABLE_KEY:'',NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:''};
run(['scripts/build-server.mjs'],{env:environment});
run(['node_modules/typescript/bin/tsc','--noEmit','-p','tsconfig.review.json'],{env:environment});
await build({configLoader:'runner',mode:'offline',envFile:false,define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':'""','import.meta.env.VITE_CLERK_PUBLISHABLE_KEY':'""'},build:{outDir:out,rollupOptions:{input:{public:'index.html',workspace:'workspace.html'}}}});
run(['scripts/build-seo.mjs'],{env:environment});
run(['../node_modules/typescript/bin/tsc','--noEmit'],{cwd:'landing',env:environment});
run(['build.mjs'],{cwd:'landing',env:environment});

const chooseLandingPublic=new Set();
// These archived asset names intentionally use the recovered landing originals.
// An additional collision indicates drift and must be reviewed before publishing.
const permittedLandingCollisions=new Set([
 'brand/auth-glass-brett-sayles.jpg',
 'brand/portfolio-import.webp',
 'brand/tacivora-symbol.svg',
 'product/atelier-lumiere-ipad.webp',
 'product/portfolio-accueil.webp',
 'product/portfolio-dossier.webp',
 'product/portfolio-entretien.webp',
 'product/portfolio-fiche.webp',
 'product/portfolio-passations.webp',
 'product/portfolio-recherche.webp',
 'product/portfolio-tva.webp',
 'product/recherche-iphone-noir.webp',
]);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const landing=resolve('landing/dist');
async function merge(dir){
 for(const e of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  if(e.name.startsWith('.'))continue;
  const file=join(dir,e.name);
  if(e.isDirectory()){await merge(file);continue}
  if(!e.isFile())throw new Error('Unexpected non-regular asset: '+file);
  const rel=relative(landing,file);
  const target=join(out,rel);
  const before=await readFile(target).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(before!==null&&rel!=='index.html'){
   const after=await readFile(file);
   if(sha(before)===sha(after))continue;
   const key=rel.replaceAll('\\','/');
   if(!permittedLandingCollisions.has(key))throw new Error('Unexpected input collision: '+rel);
   // Exact release landing asset takes precedence; publish evidence for every collision.
   chooseLandingPublic.add(rel);
  }
  await mkdir(dirname(target),{recursive:true});await copyFile(file,target);
 }
}
await merge(landing);
for(const route of ['demo','connexion','inscription','demarrer','espace','compte','invitation']){
 await copyFile(join(out,'workspace.html'),join(out,route,'index.html'));
}
const paths=(await readdir(out,{withFileTypes:true})).filter(e=>e.isDirectory()&&!e.name.startsWith('.')).map(e=>e.name);
await mkdir('evidence',{recursive:true});
await writeFile('evidence/build-report.json',JSON.stringify({out,sourceBuild:true,credentialsIncluded:false,productionReady:false,paths,landingCollisionChoices:[...chooseLandingPublic]},null,2));
console.log('Scoped source output: '+out+'. Preview only; staging and production services were not used.');
