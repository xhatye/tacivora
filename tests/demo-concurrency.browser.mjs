import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {PDFDocument} from 'pdf-lib';

// Built workspace or standard project output, no live keys or services.
const root=resolve(process.env.TACIVORA_BUILD_DIR||'dist');
const manifest=JSON.parse(await readFile(resolve(root,'.vite/manifest.json'),'utf8'));
const demo='/'+manifest['src/demo.ts'].file;
const writer='/'+Object.values(manifest).find(entry=>entry.src?.endsWith('/pdf-lib/es/index.js')).file;
const shell=await readFile(resolve(root,'workspace.html')).then(()=>'/workspace.html',()=>'/demo/index.html');
const origin='https://tacivora.test';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const deferred=()=>{let release;const promise=new Promise(resolve=>{release=resolve});return {promise,release}};
const within=async (promise,description)=>{
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(description+' did not finish before fixture release')),5000)})])}
 finally{clearTimeout(timer)}
};
const ai={started:deferred(),gate:deferred()},pdf={started:deferred(),gate:deferred()};
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
try{
 const context=await browser.newContext({serviceWorkers:'block'}),external=[],errors=[];
 await context.route('**/*',async r=>{
  const u=new URL(r.request().url()),path=u.pathname;
  if(u.origin!==origin){external.push(u.origin+path);return r.abort();}
  if(path==='/api/public/demo-ontology-chat'){
   ai.started.release();await ai.gate.promise;
   return r.fulfill({json:{engine:'ai',answer:'Proposition fictive.',questions:[],references:[],actions:[{type:'create_task',clientId:'client-atelier',ownerId:'user-lea',title:'Tâche proposée, pas enregistrée'}]}});
  }
  if(r.request().method()!=='GET'){external.push('Unexpected request '+path);return r.abort();}
  if(path.startsWith('/api/'))return r.fulfill({status:404,json:{error:'No services in offline QA.'}});
  if(path===writer){pdf.started.release();await pdf.gate.promise}
  const file=resolve(root,'.'+(path==='/demo'?shell:path));
  if(!file.startsWith(root+sep))return r.abort();
  return readFile(file).then(buf=>r.fulfill({body:buf,contentType:mime[extname(file)]||'application/octet-stream'}),()=>r.fulfill({status:404,body:''}));
 });
 const p=await context.newPage();p.on('pageerror',error=>errors.push(error.message));
 try{
  await p.goto(origin+'/demo');await p.locator('.home-search-greeting h1').waitFor();
  await p.evaluate(async url=>{
   const {demoRequest:req,demoExport:exportFile}=await import(url);
   let aiFinished=false;
   const pending=req('/ontology/chat','POST',{question:'Préparer une tâche pour notre dossier fictif',scope:'client-atelier'}).then(offer=>{aiFinished=true;return offer});
   window.fixture={req,exportFile,pending,aiFinished:()=>aiFinished};
  },demo);
  await within(ai.started.promise,'Mocked AI request');
  const current=await within(p.evaluate(async()=>{
   const f=window.fixture;const state=await f.req('/state','GET');
   return {id:state.user.id,clients:state.clients.length,hasProposal:state.tasks.some(t=>t.title==='Tâche proposée, pas enregistrée'),aiFinished:f.aiFinished()};
  }),'Committed read during AI');
  assert.deepEqual(current,{id:'user-lea',clients:6,hasProposal:false,aiFinished:false});
  const json=await within(Promise.all([p.waitForEvent('download'),p.evaluate(()=>{
   const f=window.fixture;f.exported=f.exportFile('client-atelier','json');
  })]).then(async([download])=>JSON.parse(await readFile(await download.path()))),'JSON download during AI');
  assert.equal(json.client,'Atelier Lumière');assert.ok(!json.tasks.some(t=>t.title==='Tâche proposée, pas enregistrée'));
  await p.evaluate(()=>{
   const f=window.fixture;
   f.created=f.req('/clients/client-atelier/tasks','POST',{title:'Modifiée pendant le chat'});
   f.next=f.req('/state','GET');
  });
  assert.equal(await p.evaluate(()=>window.fixture.aiFinished()),false);
  ai.gate.release();
  const after=await p.evaluate(async()=>{
   const f=window.fixture,[proposal,saved,state]=await Promise.all([f.pending,f.created,f.next,f.exported]);
   const run=await f.req('/ontology/runs/'+proposal.runId,'GET');
   return {found:state.tasks.some(t=>t.id===saved.id),proposed:run.status,audits:state.audit.filter(a=>a.action==='Dossier fictif exporté').length,
    hasUnconfirmedChange:state.tasks.some(t=>t.title==='Tâche proposée, pas enregistrée')};
  });
  assert.deepEqual(after,{found:true,proposed:'proposed',audits:1,hasUnconfirmedChange:false});

  // PDF holds an earlier snapshot. Saving, reading, and signing out must
  // still work while the writer is loading, without losing the saved task.
  const download=p.waitForEvent('download');
  await p.evaluate(()=>{const f=window.fixture;f.longExport=f.exportFile('client-atelier','pdf')});
  await within(pdf.started.promise,'PDF writer request');
  const latest=await within(p.evaluate(async()=>{
   const f=window.fixture;
   const row=await f.req('/clients/client-atelier/tasks','POST',{title:'Modifiée pendant le PDF'});
   const state=await f.req('/state','GET');
   await f.req('/logout','POST');
   const expired=await f.req('/state','GET').then(()=>false,e=>/expir/.test(e.message));
   return {id:row.id,found:state.tasks.some(t=>t.id===row.id),expired};
  }),'Save, committed state and logout during PDF');
  assert.equal(latest.found,true);assert.equal(latest.expired,true);
  pdf.gate.release();
  const file=await within(download,'PDF download');
  const document=await PDFDocument.load(await readFile(await file.path()));assert.ok(document.getPageCount()>0);
  const state=await p.evaluate(async()=>{
   const f=window.fixture;
   await f.longExport;
   await f.req('/demo','POST',{persona:'user-lea'});
   return f.req('/state','GET');
  });
  assert.ok(state.tasks.some(t=>t.id===latest.id),'PDF must not overwrite a newer save');
  assert.equal(state.audit.filter(a=>a.action==='Dossier fictif exporté').length,1,'Do not audit an old export under a signed-out profile');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Committed reads, AI proposal, concurrent JSON/PDF exports, writes, and logout passed.');
 }finally{ai.gate.release();pdf.gate.release();await context.close()}
}finally{await browser.close()}
