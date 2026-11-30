import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:4196';
const server=process.env.TACIVORA_TEST_ROOT?null:await createServer({server:{host:'127.0.0.1',port:4196,strictPort:true,watch:{ignored:['**/artifacts/**','**/capture/**']}},optimizeDeps:{entries:['workspace.html']},plugins:[{name:'workspace-test-entry',configureServer(server){server.middlewares.use((req,_res,next)=>{if(req.url?.startsWith('/demo/'))req.url='/workspace.html';next()})}}]});
await server?.listen();
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const folder=process.env.TACIVORA_QA_DIR||'artifacts/chat-messages-qa';await mkdir(folder,{recursive:true});
const report=[];
try{
 for(const width of [1440,768,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
  page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(theme=>{
   sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme',theme);
   localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
   localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
  },theme);
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
  let release,complete;
  await page.route(/\/api\/public\/assistant(?:\?|$)/,async route=>{
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   await new Promise(resolve=>{release=resolve});
   await route.fulfill({status:200,headers,json:{engine:'ai',paragraphs:['Tacivora réunit les consignes, leurs sources et les actions de reprise de chaque dossier. Vous pouvez retrouver une information, préparer une passation et suivre les tâches de votre équipe.','Les accès du dossier déterminent les informations disponibles dans le chat.'],links:[{href:'/securite',label:'Sécurité et accès'}]}});complete?.();
  });
  await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,route=>route.fulfill({status:200,headers,json:{engine:'ai',transcript:'À quoi sert Tacivora ?'}}));
  try{
   await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});await page.locator('.home-search').waitFor();
   if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();await page.getByRole('button',{name:'Chat',exact:true}).click();
   const composer=page.locator('.dossier-assistant .search-composer'),input=composer.locator('textarea');
   await composer.getByRole('button',{name:'Dicter une question',exact:true}).click();
   const voice=composer.getByRole('group',{name:'Question vocale'});await voice.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.dossier-assistant .chat-voice progress')?.value)>=1);
   await voice.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.dossier-assistant .search-composer textarea')?.value==='À quoi sert Tacivora ?');
   const metrics=async exchange=>exchange.evaluate(node=>{
    const row=node.querySelector('.user-question'),bubble=row.querySelector('p'),r=row.getBoundingClientRect(),b=bubble.getBoundingClientRect();
    const range=document.createRange();range.selectNodeContents(bubble);const text=range.getBoundingClientRect();
    return {rowWidth:r.width,bubbleWidth:b.width,textWidth:text.width,rightOffset:r.right-b.right,rowBackground:getComputedStyle(row).backgroundColor,bubbleBorder:getComputedStyle(bubble).borderTopWidth};
   });
   async function send(short=false){
    release=undefined;const response=new Promise(resolve=>{complete=resolve});
    await composer.getByRole('button',{name:'Envoyer la question',exact:true}).click();
    const pending=page.locator('.exchange[data-pending]');await pending.waitFor();const before=await metrics(pending);
    assert(Math.abs(before.rightOffset)<2);assert.equal(before.rowBackground,'rgba(0, 0, 0, 0)');
    if(short){assert(before.bubbleWidth<before.rowWidth*.85);assert(before.bubbleWidth<=before.textWidth+40)}
    for(let attempt=0;!release&&attempt<100;attempt++)await page.waitForTimeout(10);
    assert(release,'The controlled response request should have started');release();await response;
    await pending.waitFor({state:'detached'});
    const exchange=page.locator('.exchange').last();const after=await metrics(exchange);
    assert(Math.abs(after.rightOffset)<2);assert.equal(after.bubbleBorder,'1px');assert(after.bubbleWidth<=after.rowWidth*.86);
    const reply=await exchange.locator('.chat-reply').evaluate(node=>({width:node.getBoundingClientRect().width,border:getComputedStyle(node).borderTopWidth,background:getComputedStyle(node).backgroundColor,overflow:node.scrollWidth>node.clientWidth+1}));
    assert(Math.abs(reply.width-after.rowWidth)<2);assert.equal(reply.border,'1px');assert.notEqual(reply.background,after.rowBackground);assert.equal(reply.overflow,false);
    assert.equal(await exchange.locator('.chat-answer-tools button').count(),4);
    assert(await exchange.getByRole('link',{name:'Sécurité et accès'}).isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    return {before,after,reply};
   }
   const dictated=await send(true);await page.screenshot({path:folder+'/dictated-'+width+'-'+theme+'.png',fullPage:true});
   const long='Explique comment Tacivora aide une équipe à organiser les consignes et à préparer une passation. '+ 'Je souhaite comprendre comment conserver les sources et suivre le travail à effectuer. '.repeat(3)+'\nPrésente les étapes et les responsabilités de chacun.';
   await input.fill(long);const typed=await send();
   assert.equal(await page.locator('.user-question p').last().innerText(),long);
   await page.screenshot({path:folder+'/conversation-'+width+'-'+theme+'.png',fullPage:true});
   await page.reload();await page.locator('.home-search').waitFor();
   if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();await page.getByRole('button',{name:'Chat',exact:true}).click();
   await page.locator('.exchange').last().waitFor();assert.equal(await page.locator('.user-question p').last().innerText(),long);
   assert.deepEqual(errors,[]);report.push({width,theme,dictated,typed,persisted:true});console.log('Conversation bubbles verified',width,theme);
  }catch(error){await page.screenshot({path:folder+'/failure-'+width+'-'+theme+'.png',fullPage:true});throw error}
  finally{await context.close()}
 }
 await writeFile(folder+'/report.json',JSON.stringify({root,checks:report},null,2));
}finally{await browser.close();await server?.close()}
