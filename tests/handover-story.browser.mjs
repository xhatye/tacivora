import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/handover-story-preview/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/handover-story-qa';await mkdir(out,{recursive:true});
const types={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let path=new URL(req.url,'http://localhost').pathname;if(path==='/')path='/index.html';if(path==='/demo')path='/_workspace.html';let file=resolve(root,'.'+path);if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory()){try{await stat(join(file,'index.html'));file=join(file,'index.html')}catch{file+='.html'}}}catch{if(!extname(file))file+='.html'}try{const bytes=await readFile(file);if(!res.destroyed)res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(bytes)}catch{if(!res.headersSent&&!res.destroyed)res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
async function contrast(p){return p.locator('.hs-story').evaluate(main=>{
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),blend=(a,b)=>{const t=a[3]??1;return [0,1,2].map(i=>a[i]*t+b[i]*(1-t))},lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),bad=[];let min=100,checked=0;
 for(const e of main.querySelectorAll('*')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;const box=e.getBoundingClientRect();if(box.width<3||box.height<3||e.closest('[aria-hidden=true]'))continue;const s=getComputedStyle(e);if(s.clipPath==='inset(50%)')continue;let chain=[],a=e;while(a){chain.unshift(a);a=a.parentElement}let bg=[255,255,255];for(const x of chain)bg=blend(rgb(getComputedStyle(x).backgroundColor),bg);const fg=blend(rgb(s.color),bg),l1=lum(fg),l2=lum(bg),r=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05),large=parseFloat(s.fontSize)>=24;min=Math.min(min,r);checked++;if(r<(large?3:4.5)-.01)bad.push({tag:e.tagName,text:e.textContent.trim().slice(0,90),color:s.color,bg,ratio:r})}return {checked,min:+min.toFixed(2),bad};
})}
try{for(const width of (process.env.TACIVORA_QA_WIDTHS||'1440,768,390').split(',').map(Number)){
 const c=await browser.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
 await p.goto(origin);await p.locator('.hs-enabled').waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
 assert.match(await p.locator('h1').innerText(),/collaborateur s’absente/);assert.ok(await p.locator('.pv-flow').isHidden());assert.ok(await p.locator('.lt-tour').isHidden());assert.ok(await p.locator('.pv-final').isHidden());assert.equal(await p.locator('#fonctionnement').count(),1);
 assert.equal(await p.locator('.lv-value').count(),1);assert.equal(await p.locator('.hs-evidence-slot .lv-value').count(),1);
 assert.ok(await p.locator('.hs-evidence-slot .lv-heading').isHidden());
 await p.screenshot({path:out+'/hero-'+width+'.png'});
 const shotStyle='.pv-header,.tg-widget,.skip-link{visibility:hidden!important}';
 for(const s of ['.hs-situation','.hs-collect','.hs-check','.hs-act','.product-suite','.pv-offer','.lt-footer-frame']){await p.locator(s).scrollIntoViewIfNeeded();await p.waitForTimeout(500);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),s+' overflow');await p.locator(s).screenshot({path:out+'/'+s.slice(1)+'-'+width+'.png',animations:'disabled',style:shotStyle})}
 for(const img of await p.locator('.hs-story img').all())assert.ok(await img.evaluate(e=>e.complete&&e.naturalWidth>0),'generated image loaded');
 await writeFile(out+'/existing-images-'+width+'.json',JSON.stringify(await p.locator('.pv-offer img,.pv-footer img').evaluateAll(es=>es.map(e=>({src:e.currentSrc,loaded:e.complete,width:e.naturalWidth,css:{display:getComputedStyle(e).display,opacity:getComputedStyle(e).opacity,visibility:getComputedStyle(e).visibility},parents:[...function*(x){while(x){yield x;x=x.parentElement}}(e)].slice(0,4).map(x=>({cls:x.className,hidden:x.hidden,opacity:getComputedStyle(x).opacity,display:getComputedStyle(x).display}))}))),null,2));
 const tabs=p.locator('.hs-evidence-slot [role=tab]');for(let i=0;i<3;i++){await tabs.nth(i).click();assert.equal(await tabs.nth(i).getAttribute('aria-selected'),'true')}
 await p.locator('.lv-source-button').click();assert.ok(await p.locator('.lv-source-excerpt').isVisible());await tabs.first().click();await p.keyboard.press('ArrowRight');assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
 const checks=p.locator('.hs-task-list input');await checks.first().check();assert.equal(await p.locator('.hs-count').innerText(),'1 / 3 points vérifiés');await checks.nth(1).check();await checks.last().check();assert.equal(await p.locator('.hs-count').innerText(),'3 / 3 points vérifiés');await checks.first().uncheck();
 await p.locator('.lm-source').first().click();assert.ok(await p.locator('.lm-passages').isVisible());await p.locator('.lm-passages button').press('Escape');assert.ok(await p.locator('.lm-passages').isHidden());
 const contrastResult=await contrast(p);assert.deepEqual(contrastResult.bad,[]);
 // New blocks introduce no duplicated identifiers or repeated section headings.
 const duplicates=await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return [...new Set(ids.filter((v,i)=>ids.indexOf(v)!==i))]});assert.deepEqual(duplicates,[]);
 const heads=await p.locator('.hs-story h2').allTextContents();assert.equal(new Set(heads).size,heads.length);
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 await p.emulateMedia({colorScheme:'dark'});assert.equal(await p.locator('.pv-home').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(239, 239, 239)');
 await p.locator('.tg-launcher').click();assert.equal(await p.locator('.tg-launcher').getAttribute('aria-expanded'),'true');await p.locator('.tg-panel button[aria-label="Réduire le guide"]').click();assert.equal(await p.locator('.tg-launcher').getAttribute('aria-expanded'),'false');
 assert.deepEqual(errors,[]);await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:out+'/page-'+width+'.png',fullPage:true,animations:'disabled',style:shotStyle});
 results.push({width,images:2,caseSteps:3,oneSourceComparison:true,taskChecklist:true,sourceKeyboardNavigation:true,contrast:contrastResult,duplicates,errors});await c.close();
}}finally{await browser.close();server?.close()}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));console.log(JSON.stringify({origin,results}));
