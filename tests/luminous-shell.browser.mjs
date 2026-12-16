import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(process.env.TACIVORA_BUILD_DIR||'artifacts/luminous-sync/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/luminous-sync/qa';await mkdir(out,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let pathname=new URL(req.url,'http://local').pathname;if(pathname==='/')pathname='/index.html';let file=resolve(root,'.'+pathname);if(!extname(file)){try{await stat(file+'.html');file+='.html'}catch{}}if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory())file=join(file,'index.html')}catch{}try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(bytes)}catch{res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
const measure=page=>page.locator('.pv-header .pv-nav').evaluate(x=>{const s=getComputedStyle(x),r=x.getBoundingClientRect();return {background:s.backgroundColor,border:s.borderTopWidth,radius:s.borderTopLeftRadius,width:Math.round(r.width),height:Math.round(r.height),cta:x.querySelector('.pv-dark').textContent,href:x.querySelector('.pv-dark').getAttribute('href')};});
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
  let restReference,foldedReference;
  for(const path of (process.env.TACIVORA_TEST_PATHS||'/,/securite,/tarifs,/faq,/confidentialite').split(',')){
   await page.goto(origin+path,{waitUntil:'networkidle'});await page.locator('.pv-header[data-pv-scroll-header]').waitFor();await page.evaluate(()=>document.fonts.ready);
   const rest=await measure(page);assert.equal(rest.background,'rgb(239, 239, 239)');assert.equal(rest.border,'0px');assert.equal(rest.cta,'Essayer la démo');assert.equal(rest.href,'/demo');if(restReference)assert.deepEqual(rest,restReference,'same resting navigation on '+path);else restReference=rest;
   await page.evaluate(()=>scrollTo(0,240));await page.waitForFunction(()=>Number(document.querySelector('.pv-header').style.getPropertyValue('--pv-fold'))===1);
   const folded=await measure(page);assert.equal(folded.radius,'48px');if(foldedReference)assert.deepEqual(folded,foldedReference,'same folded navigation on '+path);else foldedReference=folded;
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(path==='/'){
    for(const selector of ['.pv-hero','.lt-footer-frame']){const style=await page.locator(selector).evaluate(x=>({background:getComputedStyle(x).backgroundColor,image:getComputedStyle(x).backgroundImage}));assert.deepEqual(style,{background:'rgb(23, 44, 192)',image:'none'});}
    const mark=page.locator('footer.pv-footer .privacy-mark');assert.equal(await mark.locator('img').count(),12);assert.ok(await mark.locator('img').evaluateAll(xs=>xs.every(x=>x.complete&&x.naturalWidth===192)));await mark.screenshot({path:out+'/rgpd-'+width+'.png'});
    await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/home-'+width+'.png'});await page.locator('.lt-footer-frame').screenshot({path:out+'/footer-'+width+'.png'});
   }
   if(path==='/securite'){assert.equal(await page.locator('.security-privacy-heading .privacy-mark img').count(),12);await page.locator('.security-privacy-heading').screenshot({path:out+'/security-mark-'+width+'.png'});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/security-'+width+'.png'});}
   if(path==='/tarifs'){
    assert.match(await page.locator('main').innerText(),/149/);assert.match(await page.locator('main').innerText(),/299/);
    await page.locator('.pv-header .pv-menu-trigger').click();await page.locator('#pv-navigation-panel').waitFor();assert.equal(await page.locator('#pv-navigation-panel .pv-drawer-cta').getAttribute('href'),'/demo');assert.equal(await page.locator('#pv-navigation-panel a[href="/pilote"]').count(),1);await page.keyboard.press('Escape');await page.locator('#pv-navigation-panel').waitFor({state:'hidden'});
    await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+'/pricing-'+width+'.png'});
   }
   results.push({width,path,rest,folded});
  }
  assert.deepEqual(errors,[]);await context.close();
 }
}finally{await browser.close();if(server){server.closeAllConnections();server.close()}}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));console.log(JSON.stringify({origin,checkedPages:results.length,viewports:[1440,390],sameHeader:true,flatBlue:true,twelve3dStars:true,menuWorking:true}));
