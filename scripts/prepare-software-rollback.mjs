import {INTERVIEW_TEMPLATES} from '../src/workflow-model.ts';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir,cp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const root=resolve('artifacts/software-rollback-release'),base=resolve('artifacts/guided-onboarding-release/site'),out=join(root,'site');
assert.equal(out,resolve('artifacts/software-rollback-release/site'));
const versions=JSON.parse(await readFile('artifacts/guided-onboarding-release/cache-versions.json','utf8')),account=versions.names['AccountApp-rBnSrzHc.js'],runtime=versions.names['workspace-6TnfPpcn.js'];
const previous=JSON.parse(await readFile(join(root,'published-versions.json'),'utf8').catch(()=>'{"files":[]}')),retained=new Map();for(const n of previous.files){const path=resolve(out,n);assert(path.startsWith(out+'/')||path.startsWith(out+'\\'));retained.set(n,await readFile(path))}
await mkdir(root,{recursive:true});await rm(out,{recursive:true,force:true});await cp(base,out,{recursive:true});for(const[n,bytes]of retained){await mkdir(resolve(out,n,'..'),{recursive:true});await writeFile(join(out,n),bytes)}
const published=JSON.parse(await readFile('artifacts/agent-home-release/published-versions.json','utf8'));
for(const name of published.files){const path=resolve(out,name);assert(path.startsWith(out+'/')||path.startsWith(out+'\\'));await mkdir(resolve(path,'..'),{recursive:true});await cp(resolve('artifacts/agent-home-release/site',name),path)}
const staging=join(root,'compiled');await mkdir(staging,{recursive:true});
await build({entryPoints:{'RollbackModelSelector':'src/RollbackModelSelector.tsx','OntologyPlan':'src/OntologyPlan.tsx','OntologyDemo':'src/demo.ts','AiUsageMeter':'src/AiUsageMeter.tsx','BillingControls':'src/BillingControls.tsx'},outdir:staging,bundle:true,format:'esm',platform:'browser',jsx:'automatic',minify:true,define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':JSON.stringify('https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api')},plugins:[{name:'accepted-runtime',setup(b){b.onResolve({filter:/^react(?:\/jsx-runtime)?$/},a=>({path:a.path,namespace:'shared'}));b.onLoad({filter:/.*/,namespace:'shared'},a=>({contents:a.path==='react/jsx-runtime'?`import{j}from'./${runtime}';export const{jsx,jsxs,Fragment}=j;`:`import{r}from'./${runtime}';export const{useEffect,useId,useRef,useState,forwardRef,createElement}=r;`,loader:'js'}));b.onResolve({filter:/^\.\/api$/},()=>({path:'api',namespace:'accepted'}));b.onLoad({filter:/.*/,namespace:'accepted'},()=>({contents:`export{f as api,E as download}from'./${account}';`,loader:'js'}));b.onResolve({filter:/^\.\/(?:workspace-|AccountApp-).*\.js$/},a=>({path:a.path,external:true}));}}]});
const modules=new Map();for(const n of await readdir(join(base,'assets')))if(n.endsWith('.js'))modules.set(n,await readFile(join(base,'assets',n),'utf8'));
modules.set('RollbackModelSelector.js',await readFile(join(staging,'RollbackModelSelector.js'),'utf8'));
modules.set('BillingControls.js',await readFile(join(staging,'BillingControls.js'),'utf8'));
modules.set('AiUsageMeter.js',await readFile(join(staging,'AiUsageMeter.js'),'utf8'));
modules.set('OntologyPlan.js',await readFile(join(staging,'OntologyPlan.js'),'utf8'));
modules.set(versions.names['demo-BK3uArYV.js'],await readFile(join(staging,'OntologyDemo.js'),'utf8'));
let body=modules.get(account);const replace=(before,after)=>{assert.equal(body.split(before).length-1,1,'Expected single patch: '+before.slice(0,90));body=body.replace(before,after)};
replace('collection:{label:"Collecte et relation client"','einvoice:'+JSON.stringify(INTERVIEW_TEMPLATES.einvoice)+',collection:{label:"Collecte et relation client"');
replace('className:"app-shell sw-workspace tc-workbench"','className:"app-shell sw-workspace tc-workbench rollback-neutral"');
replace('className:"home-search-actions",children:[','className:"home-search-actions",children:[e.jsx(RollbackModelSelector,{data:n,navigate:h,disabled:Y||u}),');
replace('function kn(){try{const t=localStorage.getItem(su);','function kn(){try{if(localStorage.getItem("tacivora:software-rollback:v1")!=="1"){localStorage.setItem(su,"dashboard");localStorage.setItem("tacivora:hide-sidebar","0");localStorage.setItem("tacivora:software-rollback:v1","1")}const t=localStorage.getItem(su);');
// Keep the restored interface; replace only the original chat submission and plan renderer.
const askStart=body.indexOf('async function tt(N){',body.indexOf('function To({data:'));
const askEnd=body.indexOf('function at(',askStart);
assert(askStart>0&&askEnd>askStart);
body=body.slice(0,askStart)+`async function tt(N){const k=N.text.trim();if(N.clientId!==X||!k||k.length>1e3||G)return;const Q=f.id??crypto.randomUUID();fe("");F("");Ae(k,"Préparation de la réponse");try{const result=await __askOntology(t,N,_e);u(current=>xs(h,current,Q,X,{kind:"context",id:crypto.randomUUID(),text:k,created:new Date().toISOString(),answer:result.answer,engine:"ai",context:[],references:[],ontology:result}));x({scope:X,id:Q})}catch(error){F(k);fe(error.message)}finally{K("")}}`+body.slice(askEnd);
replace('ze&&N.agent&&se.has(N.agent.clientId)&&e.jsx(av,','N.ontology&&e.jsx(OntologyPlan,{result:N.ontology,data:t,mutate:o}),ze&&N.agent&&se.has(N.agent.clientId)&&e.jsx(av,');
// Remove the now-unused phrase classifiers and name matchers from the shipped account module.
const intentStart=body.indexOf('function nv('),intentEnd=body.indexOf('function Gc(',intentStart);
assert(intentStart>0&&intentEnd>intentStart);body=body.slice(0,intentStart)+body.slice(intentEnd);
const ownerStart=body.indexOf('function rv('),ownerEnd=body.indexOf('function av(',ownerStart);
assert(ownerStart>0&&ownerEnd>ownerStart);body=body.slice(0,ownerStart)+body.slice(ownerEnd);
const billingStart=body.indexOf('function eu({realDataAccess:'),billingEnd=body.indexOf('const Ds=As;',billingStart);
assert(billingStart>0&&billingEnd>billingStart);
body=body.slice(0,billingStart)+'function eu(props){return e.jsx(AuditBillingControls,props)}'+body.slice(billingEnd);
body=`import AuditBillingControls from './BillingControls.js';`+body;
const usageStart=body.indexOf('function jv('),usageEnd=body.indexOf('function bv(',usageStart);
assert(usageStart>0&&usageEnd>usageStart);body=body.slice(0,usageStart)+'function jv(props){return e.jsx(UpdatedAiUsageMeter,props)}'+body.slice(usageEnd);
body=`import UpdatedAiUsageMeter from './AiUsageMeter.js';`+body;
body=`import OntologyPlan,{askOntology as __askOntology} from './OntologyPlan.js';`+body;
body=`import RollbackModelSelector from './RollbackModelSelector.js';`+body;modules.set(account,body);
const affected=new Set([account,'RollbackModelSelector.js','OntologyPlan.js','AiUsageMeter.js','BillingControls.js',versions.names['demo-BK3uArYV.js']]);let expanded=true;while(expanded){expanded=false;for(const[n,s]of modules)if(!affected.has(n)&&[...affected].some(dep=>s.includes(dep))){affected.add(n);expanded=true}}
const css=(await readFile(join(staging,'RollbackModelSelector.css'),'utf8'))+'\n'+(await readFile(join(staging,'OntologyPlan.css'),'utf8'))+'\n'+(await readFile(join(staging,'AiUsageMeter.css'),'utf8')),key=createHash('sha256').update([...affected].sort().map(n=>n+modules.get(n)).join('\n')+css).digest('hex').slice(0,10);
const names=new Map([...affected].map(n=>[n,n.replace(/\.js$/,`-rollback-${key}.js`)]));const rewrite=s=>{for(const[a,b]of names)s=s.replaceAll(a,b);return s};
for(const n of affected)await writeFile(join(out,'assets',names.get(n)),rewrite(modules.get(n)));
const cssName=`rollback-neutral-${key}.css`;await writeFile(join(out,'assets',cssName),css);
const privateFiles=['_account.html','_workspace.html',...['demo','espace','connexion','inscription','demarrer','compte','invitation'].map(n=>n+'/index.html')];for(const n of privateFiles){const html=rewrite(await readFile(join(base,n),'utf8')).replace('</head>',`<link rel="stylesheet" href="/assets/${cssName}"></head>`).replace(/<body\b/,'<body data-software-motion');await writeFile(join(out,n),html)}
const changed=[];const hash=s=>createHash('sha256').update(s).digest('hex');async function verify(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){const n=prefix+e.name;if(e.isDirectory())await verify(join(dir,e.name),n+'/');else if(hash(await readFile(join(base,n)))!==hash(await readFile(join(out,n))))changed.push(n)}}await verify(base);assert.deepEqual(changed.sort(),privateFiles.slice().sort());
const radiusCss=await readFile('src/site-radius.css','utf8'),radiusKey=hash(radiusCss).slice(0,10),radiusName=`site-radius-${radiusKey}.css`,radiusPages=[];await writeFile(join(out,radiusName),radiusCss);
async function addRadius(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){const n=prefix+e.name;if(e.isDirectory())await addRadius(join(dir,e.name),n+'/');else if(e.name.endsWith('.html')){const path=join(out,n),html=await readFile(path,'utf8');if(!html.includes('</head>'))continue;await writeFile(path,html.replace(/<html\b/,'<html data-site-radius').replace('</head>',`<link rel="stylesheet" href="/${radiusName}"></head>`));radiusPages.push(n)}}}await addRadius(out);
const report={key,baseline:'8ec488ae / 075625c81d',base,out,account:names.get(account),runtime:names.get(runtime),selector:names.get('RollbackModelSelector.js'),cssName,names:Object.fromEntries(names),privateFiles,changed,publicBaselineIdentical:false,publicChanges:'Only shared radius stylesheet and scope attribute',radiusKey,radiusName,radiusPages};await writeFile(join(root,'release.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({key,radiusKey,baseline:report.baseline,radiusPages:radiusPages.length,publicChanges:report.publicChanges}));
