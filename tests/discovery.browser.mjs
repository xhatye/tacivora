import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/discovery-release/site'),folder='artifacts/discovery-qa';await mkdir(folder,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');let name=u.pathname;if(name==='/')name='/index.html';else if(name==='/demo'||name==='/demo/')name='/_workspace.html';else if(!extname(name))name+='.html';const path=resolve(root,'.'+name);if(!path.startsWith(root)){res.writeHead(404).end();return}try{res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(await readFile(path))}catch{res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),checks=[];
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));const failed=[];page.on('requestfailed',r=>failed.push({url:r.url(),failure:r.failure()}));
  await context.addInitScript(()=>{sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme','dark');localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}))});
  await page.goto(origin);try{await page.locator('.lm-section').waitFor()}catch(e){await page.screenshot({path:folder+'/load-failure.png'});await writeFile(folder+'/load-failure.json',JSON.stringify({errors,failed,body:(await page.locator('body').innerText()).slice(0,2200)},null,2));throw e}await page.locator('.lv-security .trust-fact').first().waitFor();await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('.lv-security .trust-fact').count(),4);
  assert.equal(await page.evaluate(async()=>{const {installLandingMatrix}=await import('/landing-matrix.js?v=discovery-2');const home=document.createElement('div'),anchor=document.createElement('div');home.append(anchor);document.body.append(home);const dispose=installLandingMatrix(home,anchor);const mounted=!!home.querySelector('.lm-section');dispose();const removed=!home.querySelector('.lm-section');home.remove();return mounted&&removed}),true);
  assert.equal(await page.locator('.lm-chat').count(),0);
  assert.equal(await page.locator('.lt-footer-utilities').getByRole('link',{name:'Le guide',exact:true}).count(),1);
  assert.match(await page.locator('.pv-hero h1').evaluate(e=>getComputedStyle(e).fontFamily),/Tacivora Public/);
  assert.match(await page.locator('.pv-hero').evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/feTurbulence/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.screenshot({path:folder+'/hero-'+width+'.png'});
  await page.locator('.lv-security').scrollIntoViewIfNeeded();await page.screenshot({path:folder+'/security-'+width+'.png'});
  for(const path of ['/securite','/tarifs','/aide']){await page.goto(origin+path);await page.locator('.pv-site').waitFor();assert.match(await page.locator('.pv-site').evaluate(e=>getComputedStyle(e).fontFamily),/Tacivora Public/);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));if(path==='/securite'){await page.locator('.security-page .trust-facts').waitFor();assert.equal(await page.locator('.security-page .trust-fact').count(),4)}}
  await page.goto(origin+'/demo');await page.locator('.section-intro').waitFor();assert.equal(await page.locator('.section-intro h1').textContent(),'Accueil');
  await page.screenshot({path:folder+'/welcome-'+width+'.png'});await page.getByRole('button',{name:'Commencer',exact:true}).click();await page.locator('.section-intro').waitFor({state:'detached'});
  async function nav(name){if(width<760){await page.getByRole('button',{name:'Ouvrir la navigation',exact:true}).click()}await page.locator('.sidebar').getByRole('button',{name:new RegExp('^'+name+'(?:\\s|$)')}).click()}
  for(const name of ['Matrice','Passations','Reprise TVA','Dossiers clients','Importer','Bibliothèque de fiches','À valider','Chat','Paramètres du cabinet']){
   await nav(name);await page.locator('.section-intro').waitFor();await page.getByRole('button',{name:'Commencer',exact:true}).click();await page.locator('.section-intro').waitFor({state:'detached'});
  }
  await nav('Matrice');assert.equal(await page.locator('.section-intro').count(),0);await page.locator('.mx-workspace').waitFor();
  const theme=await page.locator('.app-shell').evaluate(e=>{const s=getComputedStyle(e);return {background:s.getPropertyValue('--ui-background').trim(),fill:s.getPropertyValue('--ui-fill').trim()}});assert.equal(theme.background,'#08090a');assert.equal(theme.fill,'#2f6bff');
  await page.getByRole('button',{name:'Découvrir cette rubrique',exact:true}).click();await page.locator('.section-intro').waitFor();await page.getByRole('button',{name:'Commencer',exact:true}).click();
  await page.getByRole('button',{name:'Mode sombre',exact:true}).click();assert.equal(await page.locator('.app-shell').getAttribute('data-theme'),'light');await page.screenshot({path:folder+'/matrix-light-'+width+'.png'});
  await page.reload();await page.locator('.app-shell').waitFor();await nav('Matrice');await page.locator('.mx-workspace').waitFor();assert.equal(await page.locator('.section-intro').count(),0);
  assert.deepEqual(errors,[]);checks.push({width,publicPages:4,welcomeTabs:10,remembered:true,themes:true,errors});await context.close();
 }
 // The global tour must navigate real pages rather than landing on welcome screens.
 const c=await browser.newContext({viewport:{width:1440,height:1000}});await c.addInitScript(()=>{sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}))});const p=await c.newPage();await p.goto(origin+'/demo');await p.locator('.section-intro').waitFor();await p.getByRole('button',{name:'Commencer',exact:true}).click();await p.locator('.gt-layer[open]').waitFor();
 const titles=[];for(let i=0;i<30;i++){titles.push(await p.locator('.gt-layer h2').textContent());assert.equal(await p.locator('.section-intro').count(),0);const next=p.locator('.gt-layer').getByRole('button',{name:/Suivant|Terminer|Commencer|Ouvrir/}).last();if(!await next.count())break;await next.click();if(!await p.locator('.gt-layer[open]').count())break}
 assert.ok(titles.some(t=>t.includes('Comparer plusieurs dossiers')));assert.ok(titles.some(t=>t.includes('Vérifier et partager')));checks.push({tourSteps:titles});await c.close();
 await writeFile(folder+'/checks.json',JSON.stringify({origin,checks},null,2));console.log(JSON.stringify({origin,checks}));
}finally{await browser.close();server?.close()}
