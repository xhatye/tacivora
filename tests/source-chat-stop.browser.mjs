// Run after the release rebuild, with Chromium already installed. No server,
// credentials, or live site/API access is needed; every request is intercepted.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,realpath} from 'node:fs/promises';
import {extname,isAbsolute,relative,resolve,sep} from 'node:path';

const usage=`Usage: node r29-source-stop.mjs
  (--candidate <Pages tree> | --workspace <rebuild qa> --baseline <frozen Pages tree>)
  --wrapper-sha <sha256> [--width 320,390,1440] [--ordinary]
Set CHROMIUM_PATH or PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to use preinstalled Chromium.`;
const flags=new Set(['--candidate','--workspace','--baseline','--wrapper-sha','--width']);
const args=process.argv.slice(2), options=new Map();
if(args.includes('--help')){console.log(usage);process.exit(0);}
for(let i=0;i<args.length;i++){
 const flag=args[i];assert.ok(!options.has(flag),`Duplicate argument: ${flag}`);
 if(flag==='--ordinary'){options.set(flag,true);continue;}
 assert.ok(flags.has(flag)&&args[i+1]&&!args[i+1].startsWith('--'),`Invalid argument: ${flag}\n${usage}`);
 options.set(flag,args[++i]);
}
const candidate=options.has('--candidate'), split=options.has('--workspace')&&options.has('--baseline');
assert.ok(candidate!==split&&(split||!options.has('--workspace')&&!options.has('--baseline')),usage);
const pin=options.get('--wrapper-sha');assert.match(pin??'',/^[a-f0-9]{64}$/,`A pinned wrapper SHA-256 is required.\n${usage}`);
const widths=(options.get('--width')??'390').split(',').map(Number);
assert.ok(widths.length<=3&&new Set(widths).size===widths.length&&widths.every(w=>[320,390,1440].includes(w)),usage);
const base=await realpath(options.get(candidate?'--candidate':'--baseline'));
const qa=split?await realpath(options.get('--workspace')):null;
const assets=qa?await realpath(resolve(qa,'assets-only')):null;
const namespace=qa?JSON.parse(await readFile(resolve(qa,'static-manifest.json'),'utf8')).namespace:null;
if(qa)assert.match(namespace??'',/^assets\/tacivora-workspace-[a-zA-Z0-9-]+$/,'Unexpected workspace asset namespace');
function isBelow(root,file){const path=relative(root,file);return !!path&&!isAbsolute(path)&&path!=='..'&&!path.startsWith('..'+sep);}
async function under(root,name){
 const file=await realpath(resolve(root,'.'+name));
 assert.ok(isBelow(root,file),`Asset leaves pinned tree: ${name}`);
 return readFile(file);
}
const wrapper=await under(qa??base,candidate?'/_demo-vat-dec16.html':'/preview-diff/workspace-only.html');
assert.equal(createHash('sha256').update(wrapper).digest('hex'),pin,'Workspace wrapper SHA-256 does not match the requested release');
const {chromium}=await import('playwright');
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH??process.env.CHROMIUM_PATH;
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{}),args:[
 '--disable-background-networking','--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND',
]});

const web='https://www.tacivora.com', edge='https://otsaxjkftuqkphcbjnlu.supabase.co';
const apiPath='/functions/v1/tacivora-api/api/public/';
const demoPersona='user-lea', clientId='client-atelier', client='Atelier Lumière';
const title='Atelier Lumière — Relance des pièces de novembre';
const ref={kind:'source',id:'demo-ref-atelier-releve',version:1};
const sourceQuestion='Crée une tâche à partir de ce document, puis explique quelles pièces manquent.';
const ordinaryQuestion='Propose une tâche fictive pour Léa : vérifier les justificatifs d’Atelier Lumière.';
const ordinaryAction='Vérifier les justificatifs du dossier fictif';
const recordedQuote='La facture fournisseur AL-042 et le justificatif de l’avoir AL-017 sont encore attendus.';
const injectedAnswer='Échéance certaine de la déclaration : 31 décembre 2099.';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.webp':'image/webp','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff','.avif':'image/avif'};
const cors={'Access-Control-Allow-Origin':web,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
const button=(root,name)=>root.getByRole('button',{name,exact:true});
const chat=page=>page.locator('.workspace-chat-page:visible').or(page.getByRole('complementary',{name:'Chat latéral',exact:true})).first();
const snapshot=page=>page.evaluate(()=>({db:localStorage.getItem('tacivora:fictional-demo:v1'),history:
 Object.fromEntries(Object.entries(localStorage).filter(([key])=>key.startsWith('tacivora:chat-history:')))}));

const rawDraft='  '+sourceQuestion+'  \n';
const canceledAnswer='ANCIENNE RÉPONSE FICTIVE À IGNORER APRÈS ARRÊT.';
const retriedAnswer='Lecture fictive terminée après la nouvelle demande.';
const restoreNotice=/^Attente arrêtée\. Votre brouillon est conservé\./u;
const stopName=/^Arrêter(?: l’attente)?$/u;
const latestReply=answer=>({engine:'ai',answer,references:[{...ref,quote:recordedQuote}]});
const ordinaryReply={engine:'ai',answer:'Voici une action de suivi fictive à vérifier.',questions:[],references:[],actions:[{type:'create_task',clientId,ownerId:demoPersona,title:ordinaryAction}]};
function deferred(){let release;const done=new Promise(resolve=>{release=resolve;});return {done,release};}
const waitBrowser=(page,fn,args)=>page.waitForFunction(fn,args,{timeout:7500});

async function check(width,mode){
 const ordinary=mode==='ordinary', ignoreAbort=mode==='late';
 const bodyExpected=ordinary?{question:ordinaryQuestion,scope:clientId,context:[],uploads:[],history:[],persona:demoPersona}:
  {question:sourceQuestion,context:[ref],persona:demoPersona};
 const routeName=ordinary?'demo-ontology-chat':'demo-context-chat';
 const context=await browser.newContext({viewport:{width,height:width===320?693:844},hasTouch:width<600,isMobile:width<600,
  locale:'fr-FR',timezoneId:'Europe/Paris',reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[],blocked=[],missing=[],posts=[],fixtureErrors=[];
 const stages=[deferred(),deferred()],arrivals=[deferred(),deferred()];let permitted=0;
 async function arrived(index){
  const timer=AbortSignal.timeout(7500);
  await Promise.race([arrivals[index].done,new Promise((_,reject)=>timer.addEventListener('abort',()=>reject(Error('Expected intercepted request did not arrive')), {once:true}))]);
 }
 await context.addInitScript(({target,ignoreAbort,canceledAnswer})=>{
  sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');
  localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.parse('2026-12-17T10:59:00Z'),optionalCookies:false}));
  localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
  const real=window.fetch.bind(window);window.__stopQa={started:0,aborted:[],settled:[],ghost:false};
  new MutationObserver(()=>{if(document.body?.innerText.includes(canceledAnswer))window.__stopQa.ghost=true;}).observe(document,{subtree:true,childList:true,characterData:true});
  window.fetch=(url,init)=>{
   if(new URL(typeof url==='string'||url instanceof URL?url:url.url,location.origin).href!==target||init?.method!=='POST')return real(url,init);
   const call=++window.__stopQa.started, signal=init.signal;
   if(signal?.aborted)window.__stopQa.aborted.push(call);else signal?.addEventListener('abort',()=>window.__stopQa.aborted.push(call),{once:true});
   if(ignoreAbort&&call===1){const {signal:ignored,...withoutSignal}=init;init=withoutSignal;}
   return real(url,init).then(value=>{window.__stopQa.settled.push([call,'response']);return value;},error=>{
    window.__stopQa.settled.push([call,error.name]);throw error;
   });
  };
 },{target:edge+apiPath+routeName+'?forceFunctionRegion=eu-west-3',ignoreAbort,canceledAnswer});
 await context.route('**/*',async route=>{
  const request=route.request(),u=new URL(request.url()),method=request.method();
  const identify=method+' '+u.origin+u.pathname;
  if(u.origin===edge&&u.search==='?forceFunctionRegion=eu-west-3'){
   if(method==='GET'&&u.pathname===apiPath+'ai-usage')return route.fulfill({json:{windows:[],blockedBy:[]},headers:cors});
   if(posts.length<permitted&&u.pathname===apiPath+routeName){
    if(method==='OPTIONS')return route.fulfill({status:204,headers:cors});
    if(method==='POST'){
     try{assert.deepEqual(request.postDataJSON(),bodyExpected);}catch(error){fixtureErrors.push(error.message);return route.abort();}
     const index=posts.length;posts.push(identify);arrivals[index].release();
     await stages[index].done;
     const data=ordinary?ordinaryReply:index===0?latestReply(canceledAnswer):latestReply(retriedAnswer);
     try{return await route.fulfill({json:data,headers:cors});}
     catch(error){if(mode!=='native'||index!==0)fixtureErrors.push(error.message);return;}
    }
   }
  }
  if(u.origin===web&&method==='GET'){
   if(u.pathname==='/demo'||u.pathname==='/demo/')return route.fulfill({body:wrapper,contentType:mime['.html']});
   if(!u.pathname.startsWith('/api/')){
    let path;try{path=decodeURIComponent(u.pathname);}catch{blocked.push(identify);return route.abort();}
    const type=mime[extname(path)];
    if(type&&!/[\\\x00]/u.test(path)&&!path.split('/').some(part=>part==='.'||part==='..')){
     const root=assets&&path.startsWith('/'+namespace+'/')?assets:base;
     try{return await route.fulfill({body:await under(root,path),contentType:type});}
     catch(error){missing.push(path+': '+(error.code??error.message));return route.fulfill({status:404,body:''});}
    }
   }
  }
  blocked.push(identify);return route.abort();
 });
 const page=await context.newPage();page.setDefaultTimeout(7500);page.on('pageerror',e=>errors.push(e.message));
 const signalEvents=()=>page.evaluate(()=>window.__stopQa);
 const failIfGhost=async pane=>{
  assert.ok(!(await pane.innerText()).includes(canceledAnswer)&&!(await signalEvents()).ghost,'Canceled response appeared, even briefly');
  assert.equal(await pane.locator('.ontology-plan').count(),0,'Source read must not create proposals');
 };
 try{
  await page.clock.setFixedTime(new Date('2026-12-17T11:00:00Z'));
  await page.goto(web+'/demo/');await page.locator('.app-shell').waitFor();
  const nav=button(page,'Ouvrir la navigation');if(await nav.isVisible())await nav.click();
  await button(page.locator('#workspace-sidebar'),'Dossiers clients').click();
  await page.locator('#main-content').getByRole('button',{name:/^Atelier Lumière\b/}).first().click();
  await page.getByRole('heading',{name:client,exact:true}).waitFor();
  const before=await snapshot(page);
  if(ordinary)await button(page,'Poser une question').first().click();
  else{
   await page.getByRole('tab',{name:'Documents de référence',exact:true}).click();
   const row=page.locator('.hw-sources .source-list .source-row').filter({hasText:title});await row.waitFor();
   const open=button(row,'Utiliser dans le chat : '+title);if(width<600)await open.tap();else{await open.focus();await page.keyboard.press('Enter');}
  }
  const pane=chat(page), question=pane.getByRole('textbox',{name:'Votre question sur le dossier',exact:true});await question.waitFor();
  const pending=pane.locator('.exchange[data-pending="true"]');
  const controls=pane.locator('.chat-source-stop');
  assert.equal(posts.length,0);assert.equal(await controls.count(),0);
  const send=async()=>{if(width<600)await button(pane,'Envoyer la question').tap();else await question.press('Enter');};
  await question.fill(ordinary?ordinaryQuestion:rawDraft);permitted=1;await send();await pending.waitFor();
  await arrived(0);assert.equal(posts.length,1);
  if(ordinary){
   assert.equal(await controls.count(),0);assert.equal(await pane.getByRole('button',{name:stopName}).count(),0);
   assert.equal(await pending.locator('.chat-progress-dots span').count(),3,'Ordinary pending dots remain');
   stages[0].release();await pane.locator('.ontology-plan').getByText(ordinaryAction,{exact:true}).waitFor();
   assert.ok(await button(pane,'Enregistrer la modification').isVisible());
   const db=JSON.parse((await snapshot(page)).db??'{}');assert.ok(!(db.tasks??[]).some(t=>t.title===ordinaryAction));
  }else{
   const source=pane.locator('.composer-context[aria-label="Contexte sélectionné"]').getByText(title+' · version 1',{exact:true});
   await source.waitFor();
   const stop=pending.getByRole('button',{name:stopName});await stop.waitFor();
   assert.equal(await controls.count(),1);assert.equal(await stop.getAttribute('type'),'button');
   assert.ok(await stop.evaluate(el=>el.classList.contains('chat-source-stop')&&!!el.closest('.exchange[data-pending="true"]').querySelector('.chat-progress')));
   assert.ok(await stop.isEnabled());assert.ok(await question.isDisabled());
   if(width<600)await stop.tap();else{await stop.focus();await page.keyboard.press('Enter');}
   await pending.waitFor({state:'hidden'});await waitBrowser(page,()=>window.__stopQa.aborted.includes(1));
   await pane.getByText(restoreNotice).first().waitFor();
   assert.equal(await question.inputValue(),rawDraft,'Stop must preserve the exact untrimmed draft');
   assert.ok(await question.isEnabled());await source.waitFor();assert.equal(await controls.count(),0);
   await waitBrowser(page,()=>document.activeElement?.getAttribute('aria-label')==='Votre question sur le dossier');
   await failIfGhost(pane);assert.deepEqual(await snapshot(page),before);
   if(!ignoreAbort){
    await waitBrowser(page,()=>window.__stopQa.settled.some(([call,result])=>call===1&&result==='AbortError'));
    stages[0].release();
   }
   permitted=2;await send();await pending.waitFor();await stop.waitFor();
   await arrived(1);assert.equal(posts.length,2);
   if(ignoreAbort){
    stages[0].release();
    await waitBrowser(page,()=>window.__stopQa.settled.some(([call,result])=>call===1&&result==='response'));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await failIfGhost(pane);assert.ok(await stop.isVisible(),'Late finally must not clear the newer request');
   }
   stages[1].release();const answer=pane.getByRole('article',{name:'Réponse sur le document en lecture seule',exact:true});
   await answer.getByText(retriedAnswer,{exact:true}).waitFor();await answer.getByText('Passage cité',{exact:true}).click();
   await answer.getByText(recordedQuote,{exact:true}).waitFor();assert.equal(await controls.count(),0);
   await failIfGhost(pane);assert.deepEqual(await snapshot(page),before);
  }
  assert.equal(posts.length,ordinary?1:2);assert.deepEqual(errors,[]);assert.deepEqual(blocked,[]);assert.deepEqual(missing,[]);assert.deepEqual(fixtureErrors,[]);
  console.log(`PASS source-stop ${mode} @ ${width}px`);
 }catch(error){
  console.error(JSON.stringify({mode,width,posts,blocked,missing,errors,fixtureErrors,events:await signalEvents().catch(()=>null)}));throw error;
 }finally{stages.forEach(stage=>stage.release());await context.close();}
}
try{
 for(const width of widths)await check(width,width===320?'native':'late');
 if(options.has('--ordinary'))await check(widths.at(-1),'ordinary');
}finally{await browser.close();}
