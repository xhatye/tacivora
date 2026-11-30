import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:4198';
const server=process.env.TACIVORA_TEST_ROOT?null:await createServer({server:{host:'127.0.0.1',port:4198,strictPort:true,watch:{ignored:['**/artifacts/**','**/capture/**']}},optimizeDeps:{entries:['workspace.html']},plugins:[{name:'workspace-test-entry',configureServer(server){server.middlewares.use((req,_res,next)=>{if(req.url?.startsWith('/demo/'))req.url='/workspace.html';next()})}}]});
await server?.listen();
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const folder=process.env.TACIVORA_QA_DIR||'artifacts/home-chat-reference-qa';await mkdir(folder,{recursive:true});
const report=[];
try{
 for(const width of [1440,768,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(15000);
  await context.addInitScript(theme=>{
   sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme',theme);
   localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
   localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
  },theme);
  try{
   await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});
   const home=page.locator('.home-search');await home.waitFor();
   assert.equal(await page.locator('.app-shell').getAttribute('data-theme'),theme);
   const input=home.getByRole('textbox',{name:'Votre question au cabinet'});
   const mic=home.getByRole('button',{name:'Dicter une question',exact:true});await mic.waitFor();
   assert((await mic.boundingBox()).width>=30);
   assert.equal(await home.locator('.overview-connector-logos img').count(),3);
   assert.equal(await home.locator('.overview-connector-count').innerText(),'+2');
   assert.equal(await home.locator('.home-search-shortcuts>button').count(),10);
   const metrics=await home.evaluate(node=>{const a=node.querySelector('.home-search-inner').getBoundingClientRect(),b=node.querySelector('.home-search-composer').getBoundingClientRect();return {available:a.width,composer:b.width,height:b.height,title:parseFloat(getComputedStyle(node.querySelector('h1')).fontSize),rows:new Set([...node.querySelectorAll('.home-search-shortcuts>button')].map(el=>Math.round(el.getBoundingClientRect().top))).size}});
   assert(metrics.composer>=metrics.available*.98);assert(metrics.title<=24);
   if(width===1440){assert(metrics.height<=105);assert.equal(metrics.rows,2)}
   assert(await home.getByRole('button',{name:'Préparer la reprise',exact:true}).isVisible());
   const secondary=page.locator('.home-secondary-details');assert.equal(await secondary.getAttribute('open'),null);
   assert.equal(await page.locator('.tw-queue-list>button').count(),4);
   await home.getByRole('button',{name:'Sources et connecteurs',exact:true}).click();
   const sources=page.getByRole('dialog',{name:'Sources et connecteurs',exact:true});await sources.waitFor();
   for(const provider of ['SharePoint','OneDrive','Pennylane','BOFiP','Gmail'])assert(await sources.getByRole('button',{name:new RegExp(provider)}).isVisible());
   await sources.getByRole('button',{name:/SharePoint/}).click();
   await page.getByRole('dialog',{name:'SharePoint',exact:true}).waitFor();
   await input.click();
   await home.getByRole('button',{name:'Écrire une consigne',exact:true}).click();
   assert((await input.inputValue()).includes('brouillon de consigne'));
   await input.fill('');
   await home.getByRole('button',{name:'Options de recherche',exact:true}).click();
   const options=page.getByRole('dialog',{name:'Options du chat',exact:true});
   await options.getByRole('button',{name:/Dossier/}).click();
   await page.getByRole('dialog',{name:'Périmètre du chat',exact:true}).getByRole('button',{name:'Atelier Lumière',exact:true}).click();
   await home.getByRole('button',{name:'Périmètre du chat : Atelier Lumière',exact:true}).waitFor();
   await input.blur();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const before=await home.locator('.home-search-composer').boundingBox();
   await mic.click();
   const voice=home.getByRole('group',{name:'Question vocale'});await voice.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   const during=await home.locator('.home-search-composer').boundingBox();assert.equal(Math.round(before.width),Math.round(during.width));
   await voice.getByRole('button',{name:'Arrêter l’enregistrement'}).click();
   const close=voice.getByRole('button',{name:/Annuler|Fermer|Supprimer/}).first();await close.click();await input.waitFor();
   let transcriptions=0;
   await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,async route=>{const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});transcriptions++;return route.fulfill({status:200,headers,json:{engine:'ai',transcript:'Vérifier les pièces du dossier.'}})});
   await home.getByRole('button',{name:'Démarrer la dictée',exact:true}).click();
   await voice.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.chat-voice progress')?.value)>=1);
   await voice.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.home-search textarea')?.value==='Vérifier les pièces du dossier.');
   assert.equal(transcriptions,1);assert(await home.getByRole('button',{name:'Envoyer la question',exact:true}).isEnabled());
   await input.fill('');await input.blur();
   await home.getByRole('button',{name:'Périmètre du chat : Atelier Lumière',exact:true}).click();
   await page.getByRole('dialog',{name:'Périmètre du chat',exact:true}).getByRole('button',{name:/Tout le cabinet/}).click();
   await page.screenshot({path:folder+'/accueil-'+width+'-'+theme+'.png',fullPage:true});
   await secondary.locator('summary').click();await page.getByRole('heading',{name:'Dernières fiches',exact:true}).waitFor();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await secondary.locator('summary').click();
   async function navigate(name){if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();await page.getByRole('button',{name,exact:true}).click();}
   await navigate('Chat');await page.getByRole('heading',{name:'Sur quoi travaillons-nous ?',exact:true}).waitFor();
   const chat=page.locator('.dossier-assistant .search-composer-overview');await chat.waitFor();
   assert.equal(await chat.locator('.overview-connector-logos img').count(),3);
   assert.equal(await chat.locator('.overview-connector-count').innerText(),'+2');
   const chatField=chat.locator('textarea');await chatField.fill('');
   const chatBox=await chat.locator('.home-search-composer').boundingBox();
   assert(chatBox.width<=801);assert(chatBox.height<=Math.max(metrics.height,120)+2);
   assert.equal(await chat.locator('.search-composer-start .overview-scope-tag').count(),0);
   assert.equal(await chat.locator('.home-search-actions .search-scope-trigger').count(),1);
   await chat.getByRole('button',{name:/Périmètre du chat/}).click();
   await page.getByRole('dialog',{name:'Périmètre du chat',exact:true}).getByRole('button',{name:'Atelier Lumière',exact:true}).click();
   await chat.getByRole('button',{name:'Périmètre du chat : Atelier Lumière',exact:true}).waitFor();
   await chat.getByRole('button',{name:'Sources et connecteurs',exact:true}).click();
   assert(await page.getByRole('dialog',{name:'Sources et connecteurs',exact:true}).getByRole('button',{name:/SharePoint/}).isVisible());
   await page.keyboard.press('Escape');await chatField.fill('Vérifie les justificatifs de ce dossier.');
   assert(await chat.getByRole('button',{name:'Envoyer la question',exact:true}).isEnabled());
   assert(await chat.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
   await chatField.fill('');
   await chat.getByRole('button',{name:'Dicter une question',exact:true}).click();
   const chatVoice=chat.getByRole('group',{name:'Question vocale'});await chatVoice.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.dossier-assistant .chat-voice progress')?.value)>=1);
   await chatVoice.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.dossier-assistant .search-composer textarea')?.value==='Vérifier les pièces du dossier.');
   await chatField.fill('');await chatField.blur();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:folder+'/chat-'+width+'-'+theme+'.png',fullPage:true});
   await navigate('Dossiers clients');await page.locator('.tw-td-title').filter({hasText:'Atelier Lumière'}).click();
   await page.getByRole('tab',{name:'Étapes de reprise',exact:true}).click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:folder+'/dossier-'+width+'-'+theme+'.png',fullPage:true});
   await navigate('Paramètres du cabinet');await page.locator('.cabinet-settings-layout').waitFor();
   const section=page.getByLabel('Section',{exact:true});
   if(await section.isVisible())await section.selectOption('security');else await page.getByRole('button',{name:'Accès & données',exact:true}).click();
   await page.getByRole('region',{name:'Accès & données',exact:true}).waitFor();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:folder+'/parametres-'+width+'-'+theme+'.png',fullPage:true});
   assert.deepEqual(errors,[]);report.push({width,theme,sourceMenu:true,voice:true,overflow:false,referenceLayout:metrics,visibleShortcuts:10,voiceEntryPoints:2,dossierSelection:true});
   console.log('Home chat reference verified',width,theme);
  }catch(error){await page.screenshot({path:folder+'/failure-'+width+'-'+theme+'.png',fullPage:true});throw error}
  finally{await context.close()}
 }
 await writeFile(folder+'/report.json',JSON.stringify({root,checkedAt:new Date().toISOString(),checks:report},null,2));
}finally{await browser.close();await server?.close()}
