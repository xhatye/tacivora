import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve('artifacts/agent-home-release'),site=join(root,'site');
const modules=new Map();for(const n of await readdir(join(site,'assets')))if(n.endsWith('.js'))modules.set(n,await readFile(join(site,'assets',n),'utf8'));
const changed=new Set();let headers=0;
for(const[name,body]of modules){
 let next=body;
 for(const before of ['className:"pv-btn pv-dark",href:a?"#offres":"/demo",children:a?"Voir les offres":"Essayer la démo"','className:"pv-btn pv-dark",href:"/demo",children:"Essayer la démo"']){
  if(!next.includes(before))continue;headers++;next=next.replaceAll(before,'className:"pv-btn pv-dark",href:"/inscription",children:"Essayer gratuitement"');
 }
 if(next===body)continue;
 const menu='e.jsx("button",{ref:d,type:"button",className:"pv-menu-trigger"';
 assert.ok(next.includes(menu),'Shared header contact insertion');next=next.replace(menu,'e.jsx("a",{href:"/contact",className:"pv-sales",children:"Contact"}),'+menu);
 modules.set(name,next);changed.add(name);
}
assert.ok(headers>=2,'Expected both shared public header variants');
const affected=new Set(changed);let repeat=true;while(repeat){repeat=false;for(const[name,body]of modules)if(!affected.has(name)&&[...affected].some(dep=>body.includes(dep))){affected.add(name);repeat=true}}
const key=createHash('sha256').update([...affected].sort().map(n=>n+modules.get(n)).join('\n')).digest('hex').slice(0,10);
const names=new Map([...affected].map(n=>[n,n.replace(/\.js$/,`-signup-${key}.js`)]));
const rewrite=s=>{for(const[a,b]of names)s=s.replaceAll(a,b);return s};
for(const n of affected)await writeFile(join(site,'assets',names.get(n)),rewrite(modules.get(n)));
const css=`.pv-nav-actions>.pv-sales{font-size:13px;color:inherit;text-decoration:none;padding:8px}.pv-nav-actions>.pv-sales:hover{text-decoration:underline;text-underline-offset:4px}@media(max-width:1100px){.pv-nav-actions>.pv-sales{display:none}}`;
const cssName=`entry-navigation-${key}.css`;await writeFile(join(site,cssName),css);
const html=[];async function walk(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){if(e.isDirectory()){await walk(join(dir,e.name),prefix+e.name+'/');continue}if(!e.name.endsWith('.html'))continue;const path=join(dir,e.name);let s=rewrite(await readFile(path,'utf8'));s=s.replace(/(<div class="pv-nav-actions">[\s\S]*?)(<\/div>)/g,(_,start,end)=>start.replace('<a class="pv-btn pv-dark" href="/demo">Essayer la démo</a>','<a class="pv-btn pv-dark" href="/inscription">Essayer gratuitement</a><a class="pv-sales" href="/contact">Contact</a>')+end);s=s.replace('</head>',`<link rel="stylesheet" href="/${cssName}"></head>`);await writeFile(path,s);html.push(prefix+e.name)}}await walk(site);
const release=JSON.parse(await readFile(join(root,'release.json'),'utf8'));
for(const k of ['appEntry','account','runtime','onboarding'])release[k]=names.get(release[k])||release[k];
release.publicNavigation={key,headers,cssName,names:Object.fromEntries(names),html};release.publicPagesUnchanged=false;release.publicLayoutPreserved=true;
await writeFile(join(root,'release.json'),JSON.stringify(release,null,2));console.log(JSON.stringify({key,headers,modules:affected.size,html:html.length}));
