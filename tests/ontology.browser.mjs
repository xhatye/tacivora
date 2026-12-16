import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {chromium} from 'playwright';
const live=process.env.TACIVORA_LIVE==='1';
const root=resolve('artifacts/software-rollback-release/site'),qa=resolve('artifacts/software-rollback-release/ontology-qa');await mkdir(qa,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root))throw Error();if((await stat(p)).isDirectory())p=join(p,'index.html');res.setHeader('content-type',mime[extname(p)]||'application/octet-stream');res.end(await readFile(p))}catch{res.statusCode=404;res.end('Not found')}});await new Promise(r=>server.listen(4222,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{for(const width of[1440,390])for(const theme of['light','dark']){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],requests=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(theme=>{localStorage.setItem('tacivora:workspace-theme',theme);sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');for(const v of['dashboard','clients','knowledge','review','matrix','settings'])localStorage.setItem('tacivora:section-welcome:v2:'+JSON.stringify(['demo-conseil','user-lea','admin'])+':'+v,'done')},theme);
 await page.route('**/*public/ai-usage*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({windows:[]})}));
 await page.route('**/*demo-ontology-chat*',async route=>{const b=route.request().postDataJSON();requests.push(b);
 const result=requests.length===1?{engine:'ai',answer:'Qui reprend le dossier Atelier Lumière ?',questions:['Quel collègue reprend le dossier ?'],actions:[],references:[]}:
 {engine:'ai',answer:'Voici les changements proposés pour la reprise.',questions:[],references:[],actions:[
  {type:'prepare_handover',clientId:'client-atelier',title:'Relais de Camille',ownerId:'user-thomas',contributorId:'user-camille',evidence:[]},
  {type:'create_task',clientId:'client-atelier',title:'Faire le point avec Camille',ownerId:'user-thomas',campaignId:'@new',evidence:[]},
 ]};await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
 });
 await page.goto(live?'https://www.tacivora.com/demo/':'http://127.0.0.1:4222/demo/',{waitUntil:'domcontentloaded'});await page.locator('.home-search-composer textarea').first().waitFor();
 const first='Camille pose définitivement ses dossiers le mois prochain. Organisons le relais pour Atelier Lumière.';
 await page.locator('.home-search-composer textarea').first().fill(first);await page.locator('.home-search-composer textarea').first().press('Enter');
 try{await page.getByText('Quel collègue reprend le dossier ?', {exact:true}).waitFor()}catch(e){console.log(JSON.stringify({requests,errors,text:(await page.locator('body').innerText()).slice(-8000)}));await page.screenshot({path:join(qa,'failed.png'),fullPage:true});throw e};assert.equal(requests[0].question,first);
 const input=page.locator('.assistant-chat textarea').last();await input.fill('Thomas Bernard reprend ce dossier.');await input.press('Enter');
 const plan=page.getByRole('region',{name:'Réponse et modifications proposées'}).last();await plan.getByText('Relais de Camille',{exact:true}).waitFor();
 assert(requests[1].history.some(t=>t.text.includes('Quel collègue reprend')));
 const apply=plan.getByRole('button',{name:'Enregistrer les 2 modifications'});await apply.click();await plan.getByRole('button',{name:'Enregistré',exact:true}).waitFor();
 await page.screenshot({path:join(qa,`plan-${width}-${theme}.png`),fullPage:true});
 await page.reload();if(width===390)await page.getByRole('button',{name:'Ouvrir la navigation',exact:true}).click();await page.getByRole('button',{name:'Chat',exact:true}).first().click();await page.getByText('Relais de Camille',{exact:true}).first().waitFor();await page.getByRole('button',{name:'Enregistré',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);assert.deepEqual(errors,[]);
 results.push({width,theme,semanticRequest:true,clarification:true,history:true,persistedPlan:true,refresh:true,errors});await context.close();
 }await writeFile(join(qa,live?'live-checks.json':'checks.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results))}finally{await browser.close();server.closeAllConnections();server.close()}
