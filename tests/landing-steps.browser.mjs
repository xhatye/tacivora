import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/landing-steps-preview/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/landing-steps-qa';await mkdir(out,{recursive:true});
const types={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let path=new URL(req.url,'http://localhost').pathname;if(path==='/')path='/index.html';if(path==='/demo')path='/_workspace.html';let file=resolve(root,'.'+path);if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory()){try{await stat(join(file,'index.html'));file=join(file,'index.html')}catch{file+='.html'}}}catch{if(!extname(file))file+='.html'}try{const bytes=await readFile(file);if(!res.destroyed)res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(bytes)}catch{if(!res.headersSent&&!res.destroyed)res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
async function contrast(p){return p.locator('.lt-cards').evaluate(main=>{
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),blend=(a,b)=>{const t=a[3]??1;return [0,1,2].map(i=>a[i]*t+b[i]*(1-t))},lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),bad=[];let min=100,checked=0;
 for(const e of main.querySelectorAll('*')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;const box=e.getBoundingClientRect();if(box.width<3||box.height<3||e.closest('[aria-hidden=true]'))continue;const s=getComputedStyle(e);let chain=[],a=e;while(a){chain.unshift(a);a=a.parentElement}let bg=[255,255,255];for(const x of chain)bg=blend(rgb(getComputedStyle(x).backgroundColor),bg);const fg=blend(rgb(s.color),bg),l1=lum(fg),l2=lum(bg),r=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);min=Math.min(min,r);checked++;if(r<4.49)bad.push({tag:e.tagName,text:e.textContent.trim().slice(0,80),color:s.color,bg,ratio:r})}return {checked,min:+min.toFixed(2),bad};
})}
try{for(const width of (process.env.TACIVORA_QA_WIDTHS||'1440,1120,768,390').split(',').map(Number)){
 const c=await b.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
 await p.goto(origin);await p.locator('.hi-refined').waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
 assert.match(await p.locator('h1').innerText(),/Un collaborateur s’absente/);assert.equal(await p.locator('.hs-story').count(),0);assert.ok(await p.locator('.lt-tour').isVisible());assert.ok(await p.locator('.lv-value').isVisible());assert.ok(await p.locator('.pv-final').isVisible());
 const bg=await p.locator('.pv-hero').evaluate(e=>getComputedStyle(e).backgroundImage);assert.equal(bg,await p.locator('.lt-footer-frame').evaluate(e=>getComputedStyle(e).backgroundImage));
 await p.screenshot({path:out+'/hero-'+width+'.png'});
 await p.locator('.pv-flow').scrollIntoViewIfNeeded();await p.waitForTimeout(600);
 assert.equal(await p.locator('.pv-flow-heading').evaluate(e=>getComputedStyle(e).opacity),'1');
 const boxes=await p.locator('.hi-visual').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));assert.equal(boxes.length,4);for(const r of boxes)assert.ok(Math.abs(r.w-r.h)<1,'square illustration');
 const columns=width>1100?4:width>600?2:1;assert.equal(new Set(boxes.map(r=>Math.round(r.x))).size,columns);assert.equal(new Set(boxes.map(r=>Math.round(r.y))).size,4/columns);
 for(const img of await p.locator('.lt-cards img').all())assert.ok(await img.evaluate(e=>e.complete&&e.naturalWidth>0),'existing image loaded');
 assert.ok((await p.locator('.hi-photo').evaluateAll(es=>es.map(e=>getComputedStyle(e).objectFit))).every(v=>v==='cover'));
 assert.equal(await p.locator('.hi-capture [data-hi-icon=check]').count(),1);assert.deepEqual(await p.locator('.hi-action [data-hi-icon]').evaluateAll(es=>es.map(e=>e.dataset.hiIcon)),['pieces','date','owner']);assert.equal(await p.locator('.hi-actions [data-hi-icon=check]').count(),0);
 const overlays=await p.locator('.hi-capture,.hi-actions,.hi-review').evaluateAll(es=>es.map(e=>{const a=e.getBoundingClientRect(),b=e.closest('.hi-visual').getBoundingClientRect();return {class:e.className,w:a.width,h:a.height,visualWidth:b.width,visualHeight:b.height,scroll:e.scrollWidth,client:e.clientWidth,contained:a.left>=b.left-.5&&a.right<=b.right+.5&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5&&e.scrollWidth<=e.clientWidth+1}}));assert.ok(overlays.every(o=>o.contained),JSON.stringify(overlays));
 const con=await contrast(p);assert.deepEqual(con.bad,[]);
 const shotStyle='.pv-header,.tg-widget,.skip-link{visibility:hidden!important}';await p.locator('.pv-flow').screenshot({path:out+'/fonctionnement-'+width+'.png',style:shotStyle});for(let i=0;i<4;i++)await p.locator('.hi-visual').nth(i).screenshot({path:out+'/card-'+(i+1)+'-'+width+'.png',style:shotStyle});
 assert.equal(await p.locator('.lt-navigation [data-chapter]').count(),4);for(let i=0;i<4;i++){const tab=p.locator('.lt-navigation [data-chapter]').nth(i);await tab.click();await p.waitForTimeout(700);assert.equal(await tab.getAttribute('aria-pressed'),'true');assert.ok(await p.locator('#lt-panel').isVisible());}
 await p.locator('.lt-navigation [data-chapter]').first().click();assert.ok(await p.locator('#lt-panel.lt-ai-scene').isVisible());assert.ok(await p.locator('#lt-panel .lt-ai-video video').count()>0);
 const tabs=p.locator('.lv-tabs [role=tab]');for(let i=0;i<3;i++){await tabs.nth(i).click();assert.equal(await tabs.nth(i).getAttribute('aria-selected'),'true')}
 await p.locator('.lv-source-button').click();assert.ok(await p.locator('.lv-source-excerpt').isVisible());
 await p.locator('.lm-source').first().click();assert.ok(await p.locator('.lm-passages').isVisible());await p.locator('.lm-passages button').press('Escape');
 await p.locator('.hi-scale-heading').screenshot({path:out+'/titres-'+width+'.png',style:shotStyle});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'page overflow');
 await p.emulateMedia({reducedMotion:'reduce'});await p.emulateMedia({colorScheme:'dark'});assert.equal(await p.locator('.pv-home').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(239, 239, 239)');
 assert.deepEqual(errors,[]);results.push({width,columns,squareImages:true,overlaysContained:true,distinctIcons:true,singleSaveCheck:true,animatedChapters:4,videoPreserved:true,sourceTabs:3,contrast:con,errors});await c.close();
}}finally{await b.close();server?.close()}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));console.log(JSON.stringify({origin,results}));
