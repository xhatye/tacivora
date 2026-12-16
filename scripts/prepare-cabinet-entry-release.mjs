import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir,unlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
const base=resolve('artifacts/ending-cta-release/site'),out=resolve('artifacts/cabinet-entry-release/site');
await mkdir(out,{recursive:true});
const acceptedAssets=new Set(await readdir(join(base,'assets')));
for(const name of await readdir(join(out,'assets')).catch(()=>[]))if(!acceptedAssets.has(name)){const target=resolve(out,'assets',name);assert.ok(target.startsWith(out+'/')||target.startsWith(out+'\\'));await unlink(target);}
await cp(base,out,{recursive:true});
const account='AccountApp-rBnSrzHc.js',runtime='workspace-6TnfPpcn.js',oldOnboarding='CabinetOnboarding-B6wjnPV3.js';
const plugins=[{name:'reuse-accepted-runtime',setup(b){
 b.onResolve({filter:/^react(?:\/jsx-runtime)?$/},a=>({path:a.path,namespace:'runtime'}));
 b.onLoad({filter:/.*/,namespace:'runtime'},a=>({contents:a.path==='react/jsx-runtime'?`import{j as runtime}from"./${runtime}";export const{jsx,jsxs,Fragment}=runtime;`:`import{r as React}from"./${runtime}";export default React;export const{useState,useEffect,useRef,useId,useMemo,useContext,createContext,forwardRef,createElement,cloneElement,isValidElement,Children}=React;`,loader:'js'}));
 b.onResolve({filter:/^\.\/api$/},a=>a.importer.endsWith('CabinetOnboarding.tsx')?{path:'api',namespace:'accepted'}:null);
 b.onLoad({filter:/.*/,namespace:'accepted'},()=>({contents:`export{f as api}from"./${account}"`,loader:'js'}));
 b.onResolve({filter:/^\.\/(?:workspace-6TnfPpcn|AccountApp-rBnSrzHc)\.js$/},a=>({path:a.path,external:true}));
}}];
await build({entryPoints:{'CabinetOnboarding-cabinet':'src/CabinetOnboarding.tsx','AuthScreen-cabinet':'src/AuthScreen.tsx'},outdir:join(out,'assets'),bundle:true,format:'esm',platform:'browser',jsx:'automatic',minify:true,plugins});
const modules=new Map();for(const n of await readdir(join(base,'assets')))if(n.endsWith('.js'))modules.set(n,await readFile(join(base,'assets',n),'utf8'));
for(const n of ['CabinetOnboarding-cabinet.js','AuthScreen-cabinet.js'])modules.set(n,await readFile(join(out,'assets',n),'utf8'));
let body=modules.get(account);
for(const [a,b]of [[oldOnboarding,'CabinetOnboarding-cabinet.js'],['CabinetOnboarding-CLlDbqSk.css','CabinetOnboarding-cabinet.css']]){assert.ok(body.includes(a));body=body.replaceAll(a,b);}
let count=0;body=body.replace(/e\.(jsx|jsxs)\(lp,/g,(_,kind)=>{count++;return `e.${kind}(CabinetAuthScreen,`;});assert.ok(count>0);
assert.ok(body.includes('appearance:Oa'));body=body.replaceAll('appearance:Oa','appearance:CabinetAuthAppearance');
const old='signUp:{...Zs.signUp,start:{...Zs.signUp?.start,subtitle:"Retrouvez les dossiers de votre cabinet.",subtitleCombined:"Retrouvez les dossiers de votre cabinet."}';
assert.ok(body.includes(old));body=body.replace(old,old.replaceAll('Retrouvez les dossiers de votre cabinet.','Créez votre compte, puis configurez votre cabinet.'));
body='import CabinetAuthScreen,{AUTH_APPEARANCE as CabinetAuthAppearance}from"./AuthScreen-cabinet.js";'+body;modules.set(account,body);
const affected=new Set([account,'CabinetOnboarding-cabinet.js','AuthScreen-cabinet.js']);
let expanded=true;while(expanded){expanded=false;for(const [name,body]of modules)if(!affected.has(name)&&[...affected].some(dep=>body.includes(dep))){affected.add(name);expanded=true;}}
const key=createHash('sha256').update([...affected].sort().map(n=>n+modules.get(n)).join('\n')+await readFile('src/privacy-protection.css')+await readFile('public/public-shell.css')+await readFile('src/auth-screen.css')+await readFile('src/cabinet-onboarding.css')).digest('hex').slice(0,10);
const names=new Map([...affected].map(n=>[n,n.replace(/\.js$/,`-entry-${key}.js`)]));
names.set('CabinetOnboarding-cabinet.css',`CabinetOnboarding-cabinet-${key}.css`);names.set('AuthScreen-cabinet.css',`AuthScreen-cabinet-${key}.css`);
const rewrite=s=>{for(const[a,b]of names)s=s.replaceAll(a,b);return s;};
for(const n of affected)await writeFile(join(out,'assets',names.get(n)),rewrite(modules.get(n)));
for(const n of ['CabinetOnboarding-cabinet.css','AuthScreen-cabinet.css'])await cp(join(out,'assets',n),join(out,'assets',names.get(n)));
await cp('src/privacy-protection.css',join(out,'privacy-protection.css'));await cp('public/public-shell.css',join(out,'public-shell.css'));
// Auth CSS loads after the accepted account styles; lazy onboarding CSS is mapped above.
async function html(dir){for(const e of await readdir(dir,{withFileTypes:true})){const f=join(dir,e.name);if(e.isDirectory()){await html(f);continue;}if(!e.name.endsWith('.html'))continue;let s=rewrite(await readFile(f,'utf8'));s=s.replace(/\/(privacy-protection|public-shell)\.css\?v=[^"\s]+/g,(_,name)=>`/${name}.css?v=${key}`);s=s.replace('</head>',`<link rel="stylesheet" href="/assets/${names.get('AuthScreen-cabinet.css')}"></head>`);await writeFile(f,s);}}
await html(out);
for(const n of ['CabinetOnboarding-cabinet.js','AuthScreen-cabinet.js','CabinetOnboarding-cabinet.css','AuthScreen-cabinet.css'])await unlink(join(out,'assets',n));
await writeFile('artifacts/cabinet-entry-release/cache-versions.json',JSON.stringify({key,names:Object.fromEntries(names),oldModuleUrlsRetained:true},null,2));
console.log(JSON.stringify({out,key,affected:affected.size,authComponentsReplaced:count}));
