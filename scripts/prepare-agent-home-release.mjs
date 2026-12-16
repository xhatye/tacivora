import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir,cp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const root=resolve('artifacts/agent-home-release'),base=resolve('artifacts/guided-onboarding-release/site'),out=join(root,'site');
const versions=JSON.parse(await readFile('artifacts/guided-onboarding-release/cache-versions.json','utf8'));
const account=versions.names['AccountApp-rBnSrzHc.js'],runtime=versions.names['workspace-6TnfPpcn.js'];
assert.equal(out,resolve('artifacts/agent-home-release/site'),'Only the disposable candidate site may be replaced');
const published=JSON.parse(await readFile(join(root,'published-versions.json'),'utf8').catch(()=>'{"files":[]}'));
const retained=new Map();for(const name of published.files){const path=resolve(out,name);assert.ok(path.startsWith(out+'/')||path.startsWith(out+'\\'));retained.set(name,await readFile(path));}
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
for(const[name,bytes]of retained){await mkdir(resolve(out,name,'..'),{recursive:true});await writeFile(join(out,name),bytes)}
const staging=join(root,'compiled');assert.equal(staging,resolve('artifacts/agent-home-release/compiled'));await rm(staging,{recursive:true,force:true});await mkdir(staging,{recursive:true});
const plugins=[{name:'reuse-authenticated-runtime',setup(b){
 b.onResolve({filter:/^\/fonts\//},a=>({path:a.path,external:true}));
 b.onResolve({filter:/^react(?:\/jsx-runtime)?$/},a=>({path:a.path,namespace:'runtime'}));
 b.onLoad({filter:/.*/,namespace:'runtime'},a=>({contents:a.path==='react/jsx-runtime'?`import{j as runtime}from"./${runtime}";export const{jsx,jsxs,Fragment}=runtime;`:`import{r as React}from"./${runtime}";export default React;export const{useState,useEffect,useLayoutEffect,useRef,useId,useMemo,useCallback,useContext,createContext,forwardRef,createElement,cloneElement,isValidElement,Children,useImperativeHandle,useReducer,useSyncExternalStore,useInsertionEffect,memo,lazy,Suspense,Fragment,StrictMode,useDeferredValue,startTransition,useTransition,useDebugValue,useOptimistic,use,createRef,version,Component,PureComponent}=React;`,loader:'js'}));
 b.onResolve({filter:/^\.\/api$/},()=>({path:'api',namespace:'accepted'}));
 b.onLoad({filter:/.*/,namespace:'accepted'},()=>({contents:`export{f as api,E as download,AgentExportFile as exportFile,AgentLoadState as loadState,AgentHostedDemo as hostedDemo}from"./${account}";`,loader:'js'}));
 b.onResolve({filter:/^\.\/Landing$/},()=>({path:'public-landing',namespace:'public-redirect'}));
 b.onLoad({filter:/.*/,namespace:'public-redirect'},()=>({contents:'export default function Landing(){location.assign("/");return null}',loader:'js'}));
 b.onResolve({filter:/^\.\/(?:workspace-|AccountApp-).*\.js$/},a=>({path:a.path,external:true}));
}}];
await build({entryPoints:{'AgentApp':'src/App.tsx','AgentOnboarding':'src/CabinetOnboarding.tsx'},outdir:staging,bundle:true,splitting:true,chunkNames:'agent-chunk-[hash]',format:'esm',platform:'browser',jsx:'automatic',minify:true,define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':JSON.stringify('https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api')},plugins});
const modules=new Map();for(const n of await readdir(join(base,'assets')))if(n.endsWith('.js'))modules.set(n,await readFile(join(base,'assets',n),'utf8'));
const compiled=(await readdir(staging)).filter(name=>name.endsWith('.js'));
for(const name of compiled)modules.set(name,await readFile(join(staging,name),'utf8'));
let body=modules.get(account);assert.ok(body.includes('function ru(')&&body.includes('async function Om(')&&body.includes('const Nn='));
const calls=body.match(/e\.jsx\(ru,/g)||[];assert.ok(calls.length>=2,'Expected demo and authenticated App entry points');
body=body.replaceAll('e.jsx(ru,','e.jsx(AgentWorkspace,');
const oldGuide=versions.names['CabinetOnboarding-cabinet.js'];assert.ok(body.includes(oldGuide));body=body.replaceAll(oldGuide,'AgentOnboarding.js');
body=`import AgentWorkspace from"./AgentApp.js";`+body+'\nexport{Om as AgentExportFile,Nn as AgentLoadState,Nt as AgentHostedDemo};';modules.set(account,body);
const affected=new Set([account,...compiled]);
let expanded=true;while(expanded){expanded=false;for(const [name,source]of modules)if(!affected.has(name)&&[...affected].some(dep=>source.includes(dep))){affected.add(name);expanded=true}}
const css=await readFile(join(staging,'AgentApp.css'),'utf8'),guideCss=await readFile(join(staging,'AgentOnboarding.css'),'utf8');
const key=createHash('sha256').update([...affected].sort().map(n=>n+modules.get(n)).join('\n')+css+guideCss).digest('hex').slice(0,10);
const names=new Map([...affected].map(n=>[n,n.replace(/\.js$/,`-agent-${key}.js`)]));
const rewrite=s=>{for(const[a,b]of names)s=s.replaceAll(a,b);return s};
for(const n of affected)await writeFile(join(out,'assets',names.get(n)),rewrite(modules.get(n)));
const appCss=`AgentApp-${key}.css`,obCss=`AgentOnboarding-${key}.css`;
await writeFile(join(out,'assets',appCss),css);await writeFile(join(out,'assets',obCss),guideCss);
const privateFiles=['_account.html','_workspace.html',...['demo','espace','connexion','inscription','demarrer','compte','invitation'].map(n=>n+'/index.html')];
for(const n of privateFiles){let html=rewrite(await readFile(join(base,n),'utf8'));html=html.replace('</head>',`<link rel="stylesheet" href="/assets/${appCss}"><link rel="stylesheet" href="/assets/${obCss}"></head>`);await writeFile(join(out,n),html)}
const hash=s=>createHash('sha256').update(s).digest('hex');
const changed=[];async function verify(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){const n=prefix+e.name;if(e.isDirectory())await verify(join(dir,e.name),n+'/');else if(hash(await readFile(join(base,n)))!==hash(await readFile(join(out,n))))changed.push(n)}}await verify(base);
assert.deepEqual(changed.sort(),privateFiles.slice().sort(),'Public pages and accepted assets must remain unchanged');
const report={key,base,out,changed,appEntry:names.get('AgentApp.js'),account:names.get(account),runtime:names.get(runtime),onboarding:names.get('AgentOnboarding.js'),appCss,obCss,names:Object.fromEntries(names),publicPagesUnchanged:true,existingAppCallsites:calls.length};
await writeFile(join(root,'release.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({key,appEntry:report.appEntry,changed,publicPagesUnchanged:true}));
