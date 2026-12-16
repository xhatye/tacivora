import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/secondary-theme-release/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/secondary-theme-qa';await mkdir(out,{recursive:true});
const types={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.ico':'image/vnd.microsoft.icon'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let path=new URL(req.url,'http://localhost').pathname;if(path==='/')path='/index.html';if(path==='/demo')path='/_workspace.html';let file=resolve(root,'.'+path);if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory()){try{await stat(join(file,'index.html'));file=join(file,'index.html')}catch{file+='.html'}}}catch{if(!extname(file))file+='.html'}try{const bytes=await readFile(file);if(!res.destroyed)res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(bytes)}catch{if(!res.headersSent&&!res.destroyed)res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
// Text contrast against the effective solid surface. All themed content surfaces are solid.
async function contrast(p){return p.locator('main').evaluate(main=>{
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),blend=(a,b)=>{const t=a[3]??1;return [0,1,2].map(i=>a[i]*t+b[i]*(1-t))},lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),bad=[];let checked=0,min=100;
 for(const e of main.querySelectorAll('*')){
  if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
  const box=e.getBoundingClientRect();if(box.width<3||box.height<3||e.closest('[aria-hidden=true]'))continue;
  const s=getComputedStyle(e);if(s.clipPath==='inset(50%)'||s.clip==='rect(0px, 0px, 0px, 0px)')continue;
  let chain=[],parent=e;while(parent){chain.unshift(parent);parent=parent.parentElement}let bg=[255,255,255];for(const a of chain)bg=blend(rgb(getComputedStyle(a).backgroundColor),bg);
  const fg=blend(rgb(s.color),bg),l1=lum(fg),l2=lum(bg),ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05),large=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.66&&parseInt(s.fontWeight)>=700),threshold=large?3:4.5;
  checked++;min=Math.min(min,ratio);if(ratio<threshold-.01)bad.push({tag:e.tagName,cls:e.className,text:e.textContent.trim().slice(0,85),color:s.color,bg,ratio:+ratio.toFixed(2),threshold});
 }return {checked,min:+min.toFixed(2),bad};
})}
try{for(const width of (process.env.TACIVORA_QA_WIDTHS||'1440,768,390').split(',').map(Number)){
 const c=await browser.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
 for(const name of ['tarifs','securite','pilote','faq']){
  await p.goto(origin+'/'+name);await p.locator('.pv-site main').waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1000);
  assert.equal(await p.locator('main').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(239, 239, 239)',name);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),name+' overflow');
  assert.match(await p.locator('link[rel=icon][type="image/svg+xml"]').getAttribute('href'),/favicon.svg\?v=blue/);
  await p.screenshot({path:out+'/'+name+'-top-'+width+'.png',animations:'disabled'});
  const launch=p.locator('.tg-launcher');assert.equal(await launch.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await launch.locator('.tg-chat-symbol>path').evaluate(e=>getComputedStyle(e).fill),'rgb(0, 71, 255)');
  await launch.click();assert.equal(await launch.getAttribute('aria-expanded'),'true');await launch.click();assert.equal(await launch.getAttribute('aria-expanded'),'false');
  if(name==='tarifs'){
   assert.equal(await p.locator('.pricing-amount').count(),2);assert.match(await p.locator('.pricing-amount').first().innerText(),/149/);assert.match(await p.locator('.pricing-amount').last().innerText(),/299/);
   await p.getByRole('link',{name:'Comparer les offres',exact:true}).click();
   for(const a of await p.locator('.pricing-choose').all()){await a.hover();assert.equal(await a.evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)')}
  }
  if(name==='pilote'){
   await p.locator('.pw-pilot-form input').fill('Cabinet Test');await p.locator('.pw-pilot-form button[type=submit]').click();await p.locator('.pw-pilot-draft textarea').waitFor();
   assert.ok((await p.locator('.pw-pilot-draft textarea').inputValue()).includes('Cabinet Test'));
   assert.match(await p.locator('.pw-pilot-draft a').getAttribute('href'),/^mailto:/); // Preparation only; never open or send.
  }
  const details=p.locator('main details');for(const d of await details.all()){await d.locator('summary').click();assert.ok(await d.getAttribute('open')!==null)}
  const check=await contrast(p);results.push({name,width,contrast:check});
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.pv-header .brand').first().evaluate(e=>getComputedStyle(e).color),'rgb(36, 39, 44)','Scrolled header ink');
  assert.equal(await p.locator('.pv-header .pv-dark').first().evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)','Scrolled CTA ink');
  assert.equal(await p.locator('.pv-header .pv-dark').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 71, 255)','Scrolled CTA background');
  await p.screenshot({path:out+'/'+name+'-scrolled-'+width+'.png',animations:'disabled'});
  await p.screenshot({path:out+'/'+name+'-'+width+'.png',fullPage:true,animations:'disabled',style:'.pv-header,.skip-link{visibility:hidden!important}'});
  if(name==='faq'){const last=p.locator('.public-faq-nav a').last();await last.click();await p.waitForTimeout(800);assert.equal(await last.getAttribute('aria-current'),'location')}
  await p.emulateMedia({colorScheme:'dark'});assert.equal(await p.locator('main').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(239, 239, 239)');await p.emulateMedia({colorScheme:'light'});
 }
 // Other public content keeps its original theme; the requested shared launcher still changes.
 await p.goto(origin+'/contact');await p.locator('.pv-site main').waitFor();assert.equal(await p.locator('main').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
 await p.goto(origin);await p.locator('.pv-hero').waitFor();assert.equal(await p.locator('.pv-hero').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 71, 255)');assert.equal(await p.locator('.tg-launcher').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
 await p.locator('.tg-launcher').screenshot({path:out+'/launcher-'+width+'.png'});
 assert.deepEqual(errors,[]);await c.close();
}}finally{await browser.close();server?.close()}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));
const failures=results.filter(r=>r.contrast.bad.length);console.log(JSON.stringify({origin,results},null,2));assert.deepEqual(failures,[],'Text contrast issues');
