import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:4195';
const server=process.env.TACIVORA_TEST_ROOT?null:await createServer({server:{host:'127.0.0.1',port:4195,strictPort:true,watch:{ignored:['**/artifacts/**','**/capture/**']}},optimizeDeps:{entries:['workspace.html']},plugins:[{name:'workspace-test-entry',configureServer(server){server.middlewares.use((req,_res,next)=>{if(req.url?.startsWith('/demo/'))req.url='/workspace.html';next()})}}]});
await server?.listen();
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
const folder=process.env.TACIVORA_QA_DIR||'artifacts/chat-usage-qa';await mkdir(folder,{recursive:true});const report=[];
try{
 for(const width of [1440,768,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(30000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));let used=6,failed=false,exhausted=false;
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
  await context.addInitScript(theme=>{
   sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme',theme);
   localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
  },theme);
  const payload=()=>({quotas:[],windows:[{kind:'daily',limit:30,used:exhausted?30:used,remaining:exhausted?0:30-used,resetAt:'2026-11-29T00:00:00Z'},
   {kind:'weekly',limit:50,used:exhausted?50:used+19,remaining:exhausted?0:31-used,resetAt:'2026-11-30T00:00:00Z'}]});
  await page.route(/\/api\/public\/ai-usage(?:\?|$)/,route=>route.fulfill({status:failed?503:200,headers,json:failed?{error:'Unavailable'}:payload()}));
  await page.route(/\/api\/public\/assistant(?:\?|$)/,route=>{
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});used++;
   return route.fulfill({status:200,headers,json:{engine:'ai',paragraphs:['Tacivora organise les consignes et les actions de reprise de chaque dossier.'],links:[]}});
  });
  try{
   await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});await page.locator('.home-search').waitFor();
   if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();await page.getByRole('button',{name:'Chat',exact:true}).click();
   const trigger=page.getByRole('button',{name:'Utilisation de l’IA',exact:true}),panel=page.getByRole('dialog',{name:'Utilisation de l’IA',exact:true});
   await trigger.waitFor();assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.equal(await panel.isVisible(),false);
   const bounds=await trigger.boundingBox();assert(bounds.width<=40&&bounds.height<=40&&bounds.x<width/2);
   await page.screenshot({path:folder+'/collapsed-'+width+'-'+theme+'.png',fullPage:true});
   await trigger.click();await panel.getByText('80 % restants',{exact:true}).waitFor();assert(await panel.getByText('50 % restants',{exact:true}).isVisible());
   const box=await panel.boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=900);
   assert(await panel.getByText(/Réinitialisation/).first().isVisible());assert.equal(await panel.getByRole('progressbar').count(),2);
   await page.screenshot({path:folder+'/expanded-'+width+'-'+theme+'.png',fullPage:true});
   await page.keyboard.press('Escape');assert.equal(await panel.isVisible(),false);
   const composer=page.locator('.dossier-assistant .search-composer');await composer.locator('textarea').fill('À quoi sert Tacivora ?');
   await composer.getByRole('button',{name:'Envoyer la question',exact:true}).click();await page.locator('.chat-reply').waitFor();
   await trigger.click();await panel.getByText('77 % restants',{exact:true}).waitFor();assert(await panel.getByText('48 % restants',{exact:true}).isVisible());
   await page.getByRole('heading',{name:'Chat',exact:true}).click();assert.equal(await panel.isVisible(),false);
   exhausted=true;await trigger.click();await panel.getByText('0 % restants',{exact:true}).first().waitFor();assert.equal(await panel.getByText('0 % restants',{exact:true}).count(),2);
   await page.screenshot({path:folder+'/exhausted-'+width+'-'+theme+'.png',fullPage:true});
   await page.keyboard.press('Escape');failed=true;await trigger.click();await panel.getByText('Compteurs indisponibles',{exact:true}).waitFor();
   const retry=panel.getByRole('button',{name:'Réessayer',exact:true});await retry.focus();failed=false;exhausted=false;
   await retry.press('Enter');await panel.getByText('77 % restants',{exact:true}).waitFor();
   await panel.getByRole('button',{name:'Gérer l’utilisation',exact:true}).click();await page.getByRole('heading',{name:'Usage de l’IA',exact:true}).waitFor();assert.equal(await panel.isVisible(),false);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   report.push({width,theme,position:bounds,panel:box,liveRefresh:true,exhaustion:true,retry:true,manage:true});console.log('Usage meter verified',width,theme);
  }catch(error){await page.screenshot({path:folder+'/failure-'+width+'-'+theme+'.png',fullPage:true});throw error}
  finally{await context.close()}
 }
 await writeFile(folder+'/report.json',JSON.stringify({root,checks:report},null,2));
}finally{await browser.close();await server?.close()}
