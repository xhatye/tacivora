import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/agent-home-release/site'),qa=resolve('artifacts/agent-home-release/qa');await mkdir(qa,{recursive:true});
const release=JSON.parse(await readFile('artifacts/agent-home-release/release.json','utf8'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');let p=resolve(root,'.'+decodeURIComponent(url.pathname.replace(/\/+$/,'')||'/'));if(!p.startsWith(root))throw Error();const original=p;try{if((await stat(p)).isDirectory())p=join(p,'index.html');await stat(p)}catch{p=original+'.html'}res.setHeader('content-type',mime[extname(p)]||'application/octet-stream');res.end(await readFile(p))}catch(e){console.log('404',req.url,e.message);res.statusCode=404;res.end('Not found')}});await new Promise(r=>server.listen(4207,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const report=[];
try{
 for(const width of (process.env.TACIVORA_SMOKE?[1440]:[1440,768,390,320]))for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000);
  await context.addInitScript(theme=>{localStorage.setItem('tacivora:workspace-theme',theme);localStorage.setItem('tacivora:workspace-home','dashboard');sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}))},theme);
  await page.route(/\/api\/public\/ai-usage/,route=>route.fulfill({json:{windows:['daily','weekly'].map(kind=>({kind,limit:100,used:5,remaining:95,resetAt:'2026-12-06T00:00:00Z'}))},headers:{'Access-Control-Allow-Origin':'*'}}));
  await page.goto('http://127.0.0.1:4207/demo/');
  try{await page.getByRole('heading',{name:'Sur quoi travaillons-nous ?',exact:true}).waitFor()}catch(e){console.log('BOOT ERROR',errors,await page.locator('body').innerText());throw e}
  assert.equal(await page.locator('.gt-layer[open]').count(),0);
  const home=page.locator('.agent-home');assert.equal(await home.locator('.chat-agent-starters>button').count(),3);
  const metrics=await page.evaluate(()=>{const shell=document.querySelector('.tc-workbench'),composer=document.querySelector('.agent-home .home-search-composer'),field=composer.querySelector('textarea');const c=composer.getBoundingClientRect(),t=field.getBoundingClientRect();return{overflow:document.documentElement.scrollWidth>innerWidth+1,bg:getComputedStyle(shell).backgroundColor,texture:[...document.querySelectorAll('.workspace-glyphs')].some(n=>getComputedStyle(n).display!=='none'),composer:{x:c.x,width:c.width},fieldPadding:t.x-c.x,textareaFont:getComputedStyle(field).fontSize}});
  const title=await home.getByRole('heading',{name:'Sur quoi travaillons-nous ?',exact:true}).boundingBox();const fieldBox=await home.locator('.home-search-composer').boundingBox();assert(title.y+title.height+20<=fieldBox.y,'Welcome title must not overlap composer');assert(!metrics.overflow,JSON.stringify(metrics));assert(!metrics.texture);assert(metrics.fieldPadding>=15);assert.equal(metrics.textareaFont,'16px');
  await home.getByRole('button',{name:'Préparer une reprise',exact:true}).click();assert((await home.locator('textarea').inputValue()).startsWith('Prépare la reprise'));await home.locator('textarea').fill('');
  await home.getByRole('button',{name:'Contexte utilisé',exact:true}).click();await page.getByRole('dialog',{name:'Contexte utilisé',exact:true}).waitFor();await page.keyboard.press('Escape');assert.equal(await home.getByRole('button',{name:'Contexte utilisé',exact:true}).getAttribute('aria-expanded'),'false');
  await home.getByRole('button',{name:'Modèle de l’IA',exact:true}).click();await page.getByRole('dialog',{name:'Modèle de l’IA',exact:true}).waitFor();await page.keyboard.press('Escape');
  await home.getByRole('button',{name:'Ajouter',exact:true}).click();await page.getByRole('button',{name:'Sources et connecteurs',exact:true}).click();await page.getByRole('dialog',{name:'Sources et connecteurs',exact:true}).waitFor();await page.keyboard.press('Escape');
  const mic=home.getByRole('button',{name:'Dicter une question',exact:true});assert(await mic.isVisible());
  await mic.click();const voice=home.getByRole('group',{name:'Question vocale'});await voice.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();await voice.getByRole('button',{name:'Arrêter l’enregistrement'}).click();await voice.getByRole('button',{name:/Annuler|Fermer|Supprimer/}).first().click();
  await page.screenshot({path:join(qa,`accueil-${width}-${theme}.png`),fullPage:true});
  await home.getByRole('button',{name:'Historique',exact:true}).click();await page.getByRole('dialog',{name:'Historique des chats',exact:true}).waitFor();await page.keyboard.press('Escape');
  async function nav(name){if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation',exact:true}).click();await page.locator('#workspace-sidebar').getByRole('button',{name,exact:true}).click()}
  await nav('Dossiers');await page.locator('.agent-home').waitFor({state:'detached'});assert(await page.locator('main').isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await nav('Activité');await page.locator('.desk-home').waitFor();
  if(width===1440){await page.getByRole('button',{name:'Ouvrir le chat latéral',exact:true}).click();const side=page.getByRole('complementary',{name:'Chat latéral',exact:true});await side.locator('textarea').waitFor();assert(await side.evaluate(node=>node.scrollWidth<=node.clientWidth+1),'Side chat must fit its panel');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await side.getByRole('button',{name:'Fermer le chat latéral',exact:true}).click();}
  await nav('Accueil');await home.waitFor();
  if(width===1440&&theme==='light'){
   const snapshot=await page.evaluate(async account=>{const {f:api}=await import('/assets/'+account);return api('/state')},release.account);let plans=0;
   await page.route(/\/api\/public\/demo-context-chat/,async route=>{const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});const body=route.request().postDataJSON();plans++;assert(body.plan);const evidence=body.context[0],row=(evidence.kind==='card'?snapshot.cards:snapshot.sources).find(row=>row.id===evidence.id);assert(row);return route.fulfill({headers,json:{engine:'ai',summary:'Une tâche est prête à vérifier.',tasks:[{title:'Vérifier les pièces avant la reprise',evidence:{...evidence,quote:(row.content||row.text).slice(0,100)}}]}})});
   await home.getByRole('button',{name:/Périmètre du chat/}).click();await page.getByRole('dialog',{name:'Périmètre du chat',exact:true}).getByRole('button',{name:'Atelier Lumière',exact:true}).click();
   await home.locator('textarea').fill('Prépare la reprise de Atelier Lumière avec les tâches à effectuer.');await home.getByRole('button',{name:'Envoyer la question',exact:true}).click();
   await page.locator('.agent-plan').waitFor();assert.equal(plans,1);const before=await page.evaluate(async account=>{const{f}=await import('/assets/'+account);return(await f('/state')).tasks.length},release.account);assert.equal(before,snapshot.tasks.length,'Agent proposals must not save automatically');
   await page.getByLabel('Responsable',{exact:true}).selectOption('user-lea');await page.getByRole('button',{name:'Créer la reprise et ses tâches',exact:true}).click();await page.getByRole('region',{name:'Reprise enregistrée'}).waitFor();
   const after=await page.evaluate(async account=>{const{f}=await import('/assets/'+account);return(await f('/state')).tasks.length},release.account);assert.equal(after,before+1);
   await page.screenshot({path:join(qa,'action-validee.png'),fullPage:true});
  }
  if([1440,390].includes(width)&&theme==='light')for(const path of ['/','/tarifs','/securite']){
   await page.goto('http://127.0.0.1:4207'+path);const header=page.locator('.pv-nav-actions').first();const signup=header.getByRole('link',{name:'Essayer gratuitement',exact:true});await signup.waitFor().catch(async e=>{console.log("PUBLIC HEADER",page.url(),width,path,await header.innerText().catch(()=>"no header"),errors);await page.screenshot({path:join(qa,"public-header-error.png"),fullPage:true});throw e});assert.equal(await signup.getAttribute('href'),'/inscription');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' header overflow');
   if(width===1440)assert(await header.getByRole('link',{name:'Contact',exact:true}).isVisible());
  }
  assert.deepEqual(errors,[]);report.push({width,theme,...metrics,mic:true,history:true,context:true,model:true,navigation:true,publicEntry:true,errors});await context.close();
 }
 await writeFile(join(qa,'checks.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();await new Promise(r=>server.close(r))}
