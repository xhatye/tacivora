import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {planAgent} from '../server/agent-planner.mjs';

const root=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:4197';
const server=process.env.TACIVORA_TEST_ROOT?null:await createServer({server:{host:'127.0.0.1',port:4197,strictPort:true,watch:{ignored:['**/artifacts/**','**/capture/**']}},optimizeDeps:{entries:['index.html']}});
await server?.listen();
const browser=await chromium.launch({headless:true,executablePath:process.env.TACIVORA_BROWSER_PATH||'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
const seed=JSON.parse(await readFile('src/demo-seed.json','utf8'));
const folder='artifacts/agent-workflow-qa';await mkdir(folder,{recursive:true});
try{
 for(const [width,height,theme,persona] of [[1440,1000,'light','user-lea'],[1440,1000,'dark','user-lea'],[390,844,'light','user-lea'],[390,844,'dark','user-lea'],[1440,1000,'light','user-nora']]){
  if(process.env.TACIVORA_TEST_PERSONA&&process.env.TACIVORA_TEST_PERSONA!==persona)continue;
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage();
  const errors=[];let calls=0;
  page.on('pageerror',error=>errors.push(error.message));page.setDefaultTimeout(20000);
  await context.addInitScript(persona=>{
   sessionStorage.setItem('tacivora:demo-persona:v1',persona);
   localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
   localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:'+persona+':'+(persona==='user-nora'?'manager':'admin'),'done');
  },persona);
  await page.route(/\/api\/public\/demo-context-chat(?:\?|$)/,async route=>{
   const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   const body=route.request().postDataJSON();assert.equal(body.plan,true);assert.equal(body.persona,persona);
   const items=body.context.map(ref=>{const row=(ref.kind==='card'?seed.cards:seed.sources).find(row=>row.id===ref.id);assert(row);return {...ref,name:row.title??row.name,text:row.content??row.text}});
   calls++;
   const result=await planAgent({question:body.question,items},async()=>({output:{summary:'La reprise est préparée à partir des consignes du dossier.',tasks:[{
    title:calls===1?'Contrôler les justificatifs avant la revue':'Prévoir un échange de reprise avec Julie',passage:0}]}}));
   await route.fulfill({status:200,headers,json:result});
  });
  try{
   await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});
   await page.locator('.home-search').waitFor();
   const ask=async text=>{
    const field=page.locator('.search-composer textarea');await field.fill(text);await field.press('Enter');
   };
   await ask('Prépare la reprise de Atelier Lumière et attribue les tâches à Thomas.');
   const plan=page.locator('.agent-plan').last();await plan.waitFor();
   await page.locator('.app-shell').evaluate((node,theme)=>node.setAttribute('data-theme',theme),theme);
   await plan.locator('select[aria-label="Responsable"] option[value="user-thomas"]').waitFor({state:'attached'});
   assert.equal(await plan.getByLabel('Responsable',{exact:true}).inputValue(),'user-thomas');
   await plan.getByRole('textbox',{name:'Tâche 1',exact:true}).fill('Comparer les justificatifs reçus au suivi du dossier');
   await plan.locator('summary').click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await plan.screenshot({path:folder+'/proposition-'+width+'-'+theme+'.png'});
   await plan.getByRole('button',{name:'Créer la reprise et ses tâches',exact:true}).click();
   await page.getByRole('heading',{name:'1 tâche enregistrée',exact:true}).waitFor();
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('tacivora:fictional-demo:v1')));
   const task=saved.tasks.find(task=>task.title==='Comparer les justificatifs reçus au suivi du dossier');
   assert(task);assert.equal(task.ownerId,'user-thomas');assert(task.evidence.quote);
   await page.reload({waitUntil:'domcontentloaded'});
   if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();
   await page.getByRole('button',{name:'Chat',exact:true}).click();
   await page.getByRole('heading',{name:'1 tâche enregistrée',exact:true}).waitFor();
   await page.getByRole('button',{name:'Ajouter des tâches dans le chat'}).click();
   await ask('Ajoute une tâche à la reprise de Atelier Lumière pour prévoir un échange avec Julie.');
   const addition=page.locator('.agent-plan').last();await addition.getByRole('button',{name:'Ajouter les tâches',exact:true}).waitFor();
   assert.equal(await addition.getByLabel('Passation',{exact:true}).inputValue(),task.campaignId);
   await addition.getByRole('button',{name:'Ajouter les tâches',exact:true}).click();
   await addition.getByRole('heading',{name:'1 tâche enregistrée',exact:true}).waitFor();
   await addition.getByRole('button',{name:'Ouvrir les étapes de reprise'}).click();
   await page.getByRole('tab',{name:'Étapes de reprise',exact:true}).waitFor();
   await page.getByText('Comparer les justificatifs reçus au suivi du dossier',{exact:true}).waitFor();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);assert.equal(calls,2);
   console.log('Agent workflow verified',width,theme);
  }catch(error){await page.screenshot({path:folder+'/failure-'+width+'-'+theme+'.png',fullPage:true});throw error}
  finally{await context.close()}
 }
}finally{await browser.close();await server?.close()}
