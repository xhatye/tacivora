import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir,unlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';

const base=resolve('artifacts/gdpr-mark-release/site'),out=resolve('artifacts/luminous-sync/site');
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
const renderer=resolve('artifacts/luminous-sync/render-mark.mjs');
await build({stdin:{contents:"import React from 'react';import{renderToStaticMarkup}from'react-dom/server';import PrivacyMark from './src/PrivacyMark.tsx';export const html=renderToStaticMarkup(React.createElement(PrivacyMark));",resolveDir:process.cwd()},outfile:renderer,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'}});
const rendered=(await import(pathToFileURL(renderer).href)).html;await unlink(renderer);
const stripPreload=s=>s.replace(/<link\b[^>]*rel="preload"[^>]*\/?\s*>/g,'');
const mark=stripPreload(rendered);assert.equal((mark.match(/rgpd-star-3d.png/g)||[]).length,12);
let bridge=await readFile(join(base,'gdpr-privacy.js'),'utf8');const match=bridge.match(/^const views=([\s\S]*?);let scheduled=/);assert.ok(match);
const views=JSON.parse(match[1]),oldMark=stripPreload(views.mark);assert.equal(views.security.split(oldMark).length,2);
views.mark=mark;views.security=views.security.replace(oldMark,mark);
for(const name of ['privacy','security'])views[name]=views[name].replaceAll('data-privacy-revision="3"','data-privacy-revision="4"');
bridge=bridge.replace(match[0],'const views='+JSON.stringify(views).replaceAll('<','\\u003c')+';let scheduled=').replaceAll("dataset.privacyRevision!=='3'","dataset.privacyRevision!=='4'").replaceAll("dataset.privacyRevision='3'","dataset.privacyRevision='4'");
const oldBundle='account-BfQsUXsR-native-scroll.js',newBundle='account-BfQsUXsR-shell-1.js';
let account=await readFile(join(base,'assets',oldBundle),'utf8');
for(const [a,b,count]of [['href:a?"#offres":"/demo"','href:"/demo"',2],['children:a?"Voir les offres":"Essayer la démo"','children:"Essayer la démo"',2],['...a?[]:[["Préparer un essai","/pilote"]]','...[["Préparer un essai","/pilote"]]',1]]){assert.equal(account.split(a).length,count+1);account=account.replaceAll(a,b);}
await writeFile(join(out,'assets',newBundle),account);
await writeFile(join(out,'gdpr-privacy.js'),bridge);
await cp('src/privacy-protection.css',join(out,'privacy-protection.css'));
await cp('public/public-shell.css',join(out,'public-shell.css'));
await cp('public/brand/rgpd-star-3d.png',join(out,'brand/rgpd-star-3d.png'));
const changed=[],preserved=[];
async function walk(dir,relative=''){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const rel=join(relative,entry.name);if(entry.isDirectory()){await walk(join(dir,entry.name),rel);continue;}
  const before=await readFile(join(dir,entry.name));let after=before;
  if(rel==='gdpr-privacy.js'||rel==='privacy-protection.css')after=await readFile(join(out,rel));
  else if(/\.(js|html|json)$/.test(entry.name)){
   let s=before.toString('utf8').replaceAll(oldBundle,newBundle);
   if(entry.name.endsWith('.html')){
    s=s.replaceAll(oldMark,mark).replaceAll('data-privacy-revision="3"','data-privacy-revision="4"').replace('/gdpr-privacy.js?v=gdpr-3','/gdpr-privacy.js?v=gdpr-4').replace('/privacy-protection.css?v=2','/privacy-protection.css?v=3');
    s=s.replace(/<link\b[^>]*rel="preload"[^>]*href="\/brand\/rgpd-cobalt.svg"[^>]*\/?\s*>/g,'');
    s=s.replace('</head>','<link rel="stylesheet" href="/public-shell.css?v=luminous-1"></head>');
    s=s.replace(/<header\b[^>]*class="pv-header"[\s\S]*?<\/header>/g,h=>h.replaceAll('href="#offres"','href="/demo"').replaceAll('>Voir les offres<','>Essayer la démo<'));
   }
   after=Buffer.from(s);
  }
  if(after.equals(before))preserved.push(rel);else{changed.push(rel);await writeFile(join(out,rel),after);}
 }
}
await walk(base);
// Change the names of affected modules and their importers, so a returning
// browser cannot mix cached navigation modules with the new shared styling.
const modules=new Map();for(const name of [...await readdir(join(base,'assets')),newBundle]){if(name.endsWith('.js'))modules.set(name,await readFile(join(out,'assets',name),'utf8'));}
const affected=new Set();for(const [name,body]of modules){try{if(await readFile(join(base,'assets',name),'utf8')!==body)affected.add(name);}catch{affected.add(name);}}
let expanded=true;while(expanded){expanded=false;for(const [name,body]of modules){if(!affected.has(name)&&[...affected].some(dep=>body.includes(dep))){affected.add(name);expanded=true;}}}
const version=createHash('sha256').update([...affected].sort().map(name=>name+modules.get(name)).join('\n')+await readFile('public/public-shell.css','utf8')+await readFile('src/privacy-protection.css','utf8')).digest('hex').slice(0,10);
const names=new Map([...affected].map(name=>[name,name.replace(/\.js$/,`-luminous-${version}.js`)]));
const rewrite=value=>{for(const [before,after]of names)value=value.replaceAll(before,after);return value;};
for(const [before,after]of names){await writeFile(join(out,'assets',after),rewrite(modules.get(before)));try{await cp(join(base,'assets',before),join(out,'assets',before));}catch{}}
async function updateReferences(dir){for(const e of await readdir(dir,{withFileTypes:true})){const file=join(dir,e.name);if(e.isDirectory()){await updateReferences(file);continue;}if(e.name.endsWith('.html')||e.name.endsWith('.json')){let s=rewrite(await readFile(file,'utf8'));s=s.replace('/public-shell.css?v=luminous-1','/public-shell.css?v='+version).replace('/privacy-protection.css?v=3','/privacy-protection.css?v='+version).replace('/gdpr-privacy.js?v=gdpr-4','/gdpr-privacy.js?v='+version);await writeFile(file,s);}}}
await updateReferences(out);
await writeFile('artifacts/luminous-sync/preservation.json',JSON.stringify({baseline:base,preserved:preserved.length,changed,added:[newBundle,'public-shell.css','brand/rgpd-star-3d.png'],luminousBlue:'#172cc0',colourReference:'Digital appearance sampled from the user-provided WGSN sculptural reference; not claimed as an official RGB conversion of Coloro 125-28-38.',scope:'Shared public navigation presentation and consistent demo CTA; flat hero/footer-frame blue; generated 3D star asset used twelve times. Backend and legal text unchanged.'},null,2));
await writeFile('artifacts/luminous-sync/cache-versions.json',JSON.stringify({version,renamedModules:Object.fromEntries(names),preservedOldModuleUrls:true},null,2));
console.log(JSON.stringify({out,preserved:preserved.length,changed:changed.length,added:3}));
