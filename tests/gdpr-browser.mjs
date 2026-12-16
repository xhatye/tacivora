import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(process.env.TACIVORA_SITE_DIR||'artifacts/gdpr-release/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/compliance-2026-12-04/browser',disclosure=process.env.TACIVORA_PRIVACY_DISCLOSURE==='true';await mkdir(out,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let pathname=new URL(req.url,'http://local').pathname;if(pathname==='/')pathname='/index.html';let file=resolve(root,'.'+pathname);if(!extname(file)){try{await stat(file+'.html');file+='.html'}catch{}}if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory())file=join(file,'index.html')}catch{if(!extname(file))file+='.html'}try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(bytes)}catch{res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
  await page.goto(origin+'/confidentialite');await page.locator('main[data-gdpr-version="2026-12-04"]').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
  const main=page.locator('main.ac-legal');assert.equal(await main.count(),1);assert.equal(await main.locator('h1').count(),1);assert.match(await main.innerText(),/Version du 4 décembre 2026/);assert.match(await main.innerText(),/IA, dictée et connecteurs du cabinet/);assert.match(await main.innerText(),/sans les jetons des connexions externes/);assert.ok(!(await main.innerText()).includes('Pour de futurs dossiers réels'));
  assert.equal(await main.locator('a[href^="mailto:contact@tacivora.com"]').count()>0,true);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const button=main.getByRole('button',{name:'Préférences de cookies'});assert.equal(await button.count(),1);await button.click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Enregistrer mes préférences',exact:true}).click();
  await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/privacy-'+width+'.png'});
  await page.goto(origin+'/');await page.locator('.pv-home').waitFor();assert.match(await page.locator('h1').innerText(),/Un collaborateur s’absente/);assert.equal(await page.locator('.lr-start').count(),0,'unaccepted scroll preview is not deployed');
  await page.locator('a[href="/confidentialite"]:visible').last().click();await page.waitForLoadState('networkidle');await page.locator('main[data-gdpr-version="2026-12-04"]').waitFor();assert.equal(await page.locator('main.ac-legal').count(),1);assert.deepEqual(errors,[]);
  if(disclosure){
   await page.waitForFunction(()=>document.querySelector('main.ac-legal')?.textContent?.includes('ne détient pas de certification RGPD'));
   assert.match(await main.innerText(),/400 jours/);assert.match(await main.innerText(),/ne détient pas de certification RGPD/);
   await page.goto(origin+'/');const mark=page.locator('.privacy-mark:visible');await mark.waitFor();assert.equal(await mark.count(),1);assert.doesNotMatch(await mark.innerText(),/conforme|certifi/i);if(process.env.TACIVORA_STAR_MARK==='true'){assert.equal(await mark.locator('img').evaluate(x=>x.complete&&x.naturalWidth>0),true);await mark.screenshot({path:out+'/mark-'+width+'.png'});}await page.locator('footer.pv-footer:visible,footer.tv-footer:visible').screenshot({path:out+'/footer-'+width+'.png'});await mark.click();await page.locator('main[data-privacy-revision]').waitFor();assert.match(page.url(),/#protection-des-donnees$/);assert.equal(await page.locator('#protection-des-donnees').count(),1);
   await page.goto(origin+'/securite#intelligence-artificielle');await page.locator('main.security-page[data-privacy-revision]').waitFor();assert.equal(await page.locator('#intelligence-artificielle').evaluate(x=>x.open),true);assert.match(await page.locator('main').innerText(),/Comment le RGPD est-il pris en compte/);assert.match(await page.locator('#intelligence-artificielle').innerText(),/annexe doit être acceptée/);if(process.env.TACIVORA_STAR_MARK==='true'){assert.equal(await page.locator('.security-privacy-heading .privacy-mark img').evaluate(x=>x.complete&&x.naturalWidth>0),true);await page.locator('.security-privacy-heading').screenshot({path:out+'/security-mark-'+width+'.png'});}await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/security-'+width+'.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  }
  results.push({width,noticeUpdated:true,cookiesWorking:true,navigationWorking:true,noOverflow:true,errors});await context.close();
 }
 const noJs=await browser.newContext({javaScriptEnabled:false}),page=await noJs.newPage();await page.goto(origin+'/confidentialite');assert.match(await page.locator('main.ac-legal').innerText(),/Version du 4 décembre 2026/);assert.match(await page.locator('main.ac-legal').innerText(),/sans les jetons des connexions externes/);await noJs.close();
}finally{await browser.close();if(server){server.closeAllConnections();server.close()}}
await writeFile(out+'/checks.json',JSON.stringify({origin,staticNoticeUpdated:true,results},null,2));console.log(JSON.stringify({origin,staticNoticeUpdated:true,results}));
