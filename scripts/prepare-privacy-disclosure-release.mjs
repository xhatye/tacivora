import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir,unlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const base=resolve('artifacts/gdpr-release/site'),out=resolve('artifacts/gdpr-mark-release/site');
await mkdir(out,{recursive:true});await cp(base,out,{recursive:true});
const renderer=resolve('artifacts/gdpr-mark-release/render.mjs');
await build({stdin:{contents:"import React from 'react';import{renderToStaticMarkup as render}from'react-dom/server';import PrivacyNotice from './src/PrivacyNotice.tsx';import SecurityPage from './src/SecurityPage.tsx';import PrivacyMark from './src/PrivacyMark.tsx';export const views={privacy:render(React.createElement(PrivacyNotice)),security:render(React.createElement(SecurityPage)),mark:render(React.createElement(PrivacyMark))};",resolveDir:process.cwd()},outfile:renderer,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'}});
const {views}=await import(pathToFileURL(renderer).href);await unlink(renderer);
// React may prepend image preload hints; the bridge replaces main's children only.
for(const name of ['privacy','security']){const match=views[name].match(/<main\b[\s\S]*<\/main>/);assert.ok(match,'single rendered main required');views[name]=match[0];}
views.privacy=views.privacy.replace('<main class="ac-legal"','<main data-gdpr-version="2026-12-04" data-privacy-revision="3" class="ac-legal"').replace('<button type="button" class="text-button"','<button data-gdpr-cookies="true" type="button" class="text-button"');
views.security=views.security.replace('<main class="ac-public security-page"','<main data-privacy-revision="3" class="ac-public security-page"');
assert.ok(views.privacy.includes('protection-des-donnees'));assert.ok(views.security.includes('Comment le RGPD'));assert.ok(!/certifié|conforme|label/i.test(views.mark.replace(/<[^>]*>/g,'')));
const serial=JSON.stringify(views).replaceAll('<','\\u003c');
const bridge=`const views=${serial};let scheduled=false,anchorKey='';function followAnchor(){const key=location.pathname+location.hash;if(key===anchorKey)return;anchorKey=key;if(!location.hash)return;let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}const target=document.getElementById(id);if(!target)return;if(target instanceof HTMLDetailsElement)target.open=true;requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));}function mount(){scheduled=false;const route=location.pathname.replace(/\\/$/,'');const main=document.querySelector(route==='/confidentialite'?'main.ac-legal':route==='/securite'?'main.security-page':'main[data-unused]');if(main&&main.dataset.privacyRevision!=='3'){const t=document.createElement('template');t.innerHTML=route==='/confidentialite'?views.privacy:views.security;main.replaceChildren(...t.content.firstElementChild.childNodes);main.dataset.privacyRevision='3';if(route==='/confidentialite')main.dataset.gdprVersion='2026-12-04';anchorKey='';}for(const footer of document.querySelectorAll('.pv-footer-bottom,.tv-footer-bottom')){if(!footer.querySelector('.privacy-mark')){const t=document.createElement('template');t.innerHTML=views.mark;footer.append(t.content);}}followAnchor();}document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('[data-gdpr-cookies]'))window.dispatchEvent(new Event('tacivora:open-cookies'));});window.addEventListener('hashchange',()=>{anchorKey='';mount()});new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}).observe(document.getElementById('root'),{childList:true,subtree:true});mount();`;
await writeFile(join(out,'gdpr-privacy.js'),bridge);await cp('src/privacy-protection.css',join(out,'privacy-protection.css'));await cp('public/brand/rgpd-cobalt.svg',join(out,'brand/rgpd-cobalt.svg'));
let preserved=0;const changed=[];let notices=0,securities=0;
async function walk(dir,relative=''){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const rel=join(relative,entry.name),file=join(dir,entry.name);if(entry.isDirectory()){await walk(file,rel);continue;}
  const bytes=await readFile(file);if(rel==='gdpr-privacy.js'){changed.push(rel);continue;}
  let output=bytes;
  if(entry.name.endsWith('.html')){
   let html=bytes.toString('utf8');assert.ok(html.includes('/gdpr-privacy.js?v=gdpr-1'));
   html=html.replace('/gdpr-privacy.js?v=gdpr-1','/gdpr-privacy.js?v=gdpr-3').replace('</head>','<link rel="stylesheet" href="/privacy-protection.css?v=2"></head>');
   if(rel==='confidentialite.html'){assert.match(html,/<main[^>]*class="ac-legal"[^>]*>[\s\S]*?<\/main>/);html=html.replace(/<main[^>]*class="ac-legal"[^>]*>[\s\S]*?<\/main>/,views.privacy);notices++;}
   if(rel==='securite.html'){assert.match(html,/<main[^>]*class="ac-public security-page"[^>]*>[\s\S]*?<\/main>/);html=html.replace(/<main[^>]*class="ac-public security-page"[^>]*>[\s\S]*?<\/main>/,views.security);securities++;}
   html=html.replace(/(<div class="[^"]*(?:pv|tv)-footer-bottom[^"]*">)/g,'$1'+views.mark);
   output=Buffer.from(html);
  }
  if(bytes.equals(output))preserved++;else{changed.push(rel);await writeFile(join(out,rel),output);}
 }
}
await walk(base);assert.equal(notices,1);assert.equal(securities,1);
const report={baseline:base,preservedFiles:preserved,changed,added:['privacy-protection.css','brand/rgpd-cobalt.svg'],scope:'Privacy disclosures, security explanations and factual footer link. No certification claim or backend changes.',bridgeSha256:createHash('sha256').update(bridge).digest('hex')};
await writeFile('artifacts/gdpr-mark-release/preservation.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,preservedFiles:preserved,changedFiles:changed.length,addedFiles:2}));
