import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const root=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:4194';
const server=process.env.TACIVORA_TEST_ROOT?null:await createServer({server:{host:'127.0.0.1',port:4194,strictPort:true,watch:{ignored:['**/artifacts/**','**/capture/**']}},optimizeDeps:{entries:['workspace.html']},plugins:[{name:'workspace-entry',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.url?.startsWith('/demo/'))req.url='/workspace.html';next()})}}]});
await server?.listen();
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const folder=process.env.TACIVORA_QA_DIR||'artifacts/dossier-readability-qa';await mkdir(folder,{recursive:true});const report=[];
try{for(const width of [1440,768,390])for(const theme of ['light','dark']){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(theme=>{sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme',theme);localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done')},theme);
 const dictated='Qui reprend les relances de Julie pendant son absence ?';let calls=0;
 await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,route=>{const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});calls++;return route.fulfill({json:{engine:'ai',transcript:dictated},headers})});
 async function nav(name){if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation',exact:true}).click();await page.getByRole('button',{name,exact:true}).click()}
 async function overflow(){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow')}
 try{
  await page.goto(root+'/demo/');await page.locator('.home-search').waitFor();
  const favicon=await page.locator('link[rel=icon]').getAttribute('href');assert.match(favicon,/favicon\.png/);const iconResponse=await page.request.get(new URL(favicon,root).href);assert.equal(iconResponse.status(),200);assert.match(iconResponse.headers()['content-type'],/image\/png/);
  await page.getByRole('button',{name:'Suivi du cabinet',exact:true}).click();await page.locator('.op-stacked').waitFor();
  const palette=await page.evaluate(()=>Object.fromEntries(['valid','pending','invalid'].map(k=>[k,getComputedStyle(document.querySelector('.op-legend i.'+k)).backgroundColor])));
  const stacked=await page.locator('.op-stacked>span').evaluateAll(els=>els.map(el=>({kind:el.className,color:getComputedStyle(el).backgroundColor})));for(const s of stacked)assert.equal(s.color,palette[s.kind]);
  await page.getByRole('button',{name:'Indicateurs',exact:true}).click();const colors=await page.locator('.tw-insight-panel').first().locator('.tw-insight-track>span').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundColor));assert.deepEqual(colors,[palette.valid,palette.pending,palette.invalid]);await overflow();
  await nav('Dossiers clients');await page.locator('.tw-td-title').filter({hasText:'Atelier Lumière'}).click();
  const dossier=page.locator('.client-dossier');await page.screenshot({path:`${folder}/overview-${width}-${theme}.png`,fullPage:true});
  await dossier.getByRole('tab',{name:'Préparer la reprise',exact:true}).click();await page.locator('.hw-finding').first().waitFor();
  assert.equal(await page.locator('.hw-finding[open]').count(),0);const checkCount=await page.locator('.hw-finding').count();assert(checkCount>0);
  await page.screenshot({path:`${folder}/checks-${width}-${theme}.png`,fullPage:true});
  await page.locator('.hw-finding>summary').first().click();assert(await page.locator('.hw-finding-content').first().isVisible());await overflow();
  await page.getByRole('tab',{name:'Questions',exact:true}).click();const field=page.locator('#hw-panel-questions>.hw-panel .dictation-field');
  await field.locator('textarea').fill('Question dictée :');await field.getByRole('button',{name:'Dicter dans ce champ'}).click();await field.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
  await page.waitForFunction(()=>Number(document.querySelector('#hw-panel-questions .chat-voice progress')?.value)>=1);await field.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();
  await page.waitForFunction(text=>document.querySelector('#hw-panel-questions textarea')?.value.includes(text),dictated);assert.equal(calls,1);assert((await field.locator('textarea').inputValue()).startsWith('Question dictée :'));assert.equal(await page.locator('.chat-voice').count(),0);
  await page.screenshot({path:`${folder}/question-${width}-${theme}.png`,fullPage:true});await page.getByRole('button',{name:'Poser la question',exact:true}).click();await page.locator('.hw-question h3').filter({hasText:dictated}).waitFor();
  for(let i=0;i<4;i++){await page.getByRole('tab',{name:'Contrôles',exact:true}).click();await page.getByRole('tab',{name:'Questions',exact:true}).click();assert.equal(await field.locator('.field-mic').count(),1);assert.equal(await page.locator('.chat-voice').count(),0)}
  await dossier.getByRole('tab',{name:'Étapes de reprise',exact:true}).click();const task=page.getByRole('textbox',{name:'Nouvelle étape de reprise'});await task.fill('Vérifier la relève des relances de Julie.');assert.equal(await page.locator('.dossier-task-form .field-mic').count(),1);await page.locator('.dossier-task-form').getByRole('button',{name:'Ajouter',exact:true}).click();await page.getByText('Vérifier la relève des relances de Julie.',{exact:true}).waitFor();await overflow();
  await page.reload();await page.locator('.home-search').waitFor();await nav('Dossiers clients');await page.locator('.tw-td-title').filter({hasText:'Atelier Lumière'}).click();await dossier.getByRole('tab',{name:'Préparer la reprise',exact:true}).click();await page.getByRole('tab',{name:'Questions',exact:true}).click();await page.locator('.hw-question h3').filter({hasText:dictated}).waitFor();
  assert.deepEqual(errors,[]);report.push({width,theme,checkCount,palette,dictation:true,persistence:true,favicon:true});console.log('Dossier, dictation, palette and favicon verified',width,theme);
 }catch(error){await page.screenshot({path:`${folder}/failure-${width}-${theme}.png`,fullPage:true});throw error}finally{await context.close()}
}await writeFile(folder+'/report.json',JSON.stringify(report,null,2))}finally{await browser.close();await server?.close()}
