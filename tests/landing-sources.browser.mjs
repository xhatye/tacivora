import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/landing-sources-preview/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/landing-sources-qa';await mkdir(out,{recursive:true});
const types={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let path=new URL(req.url,'http://localhost').pathname;if(path==='/')path='/index.html';if(path==='/demo')path='/_workspace.html';let file=resolve(root,'.'+path);if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory()){try{await stat(join(file,'index.html'));file=join(file,'index.html')}catch{file+='.html'}}}catch{if(!extname(file))file+='.html'}try{const bytes=await readFile(file);if(!res.destroyed)res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(bytes)}catch{if(!res.headersSent&&!res.destroyed)res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
async function contrast(p){return p.locator('.lv-value').evaluate(main=>{
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),blend=(a,b)=>{const t=a[3]??1;return [0,1,2].map(i=>a[i]*t+b[i]*(1-t))},lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),bad=[];let min=100,checked=0;
 for(const e of main.querySelectorAll('*')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;const box=e.getBoundingClientRect();if(box.width<3||box.height<3||e.closest('[aria-hidden=true]'))continue;const s=getComputedStyle(e);if(s.clipPath==='inset(50%)'||s.clip==='rect(0px, 0px, 0px, 0px)')continue;let chain=[],a=e;while(a){chain.unshift(a);a=a.parentElement}let bg=[255,255,255];for(const x of chain)bg=blend(rgb(getComputedStyle(x).backgroundColor),bg);const fg=blend(rgb(s.color),bg),l1=lum(fg),l2=lum(bg),r=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);min=Math.min(min,r);checked++;if(r<4.49)bad.push({tag:e.tagName,text:e.textContent.trim().slice(0,80),color:s.color,bg,ratio:r})}return {checked,min:+min.toFixed(2),bad};
})}
try{for(const width of (process.env.TACIVORA_QA_WIDTHS||'1440,1120,768,390').split(',').map(Number)){
 const c=await b.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
 await p.goto(origin);await p.locator('.lc-refined').waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
 assert.equal(await p.locator('.pv-header .pv-nav').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(239, 239, 239)');assert.equal(await p.locator('.pv-header .pv-nav').evaluate(e=>getComputedStyle(e).borderTopColor),'rgba(0, 0, 0, 0)');
 await p.screenshot({path:out+'/header-'+width+'.png'});
 assert.equal(await p.locator('.hi-card').count(),4);assert.ok(await p.locator('.lt-tour').isVisible());assert.match(await p.locator('h1').innerText(),/Un collaborateur s’absente/);
 await p.locator('.lv-value').scrollIntoViewIfNeeded();await p.waitForTimeout(500);assert.ok(await p.locator('.lv-scene-copy').isHidden());
 assert.equal(await p.locator('.lc-sources .lv-logo-row').count(),2);assert.notEqual(await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 const t1=await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).transform);await p.waitForTimeout(250);const t2=await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).transform);assert.notEqual(t1,t2,'connector marquee moves');
 const tabs=p.locator('.lc-demo [role=tab]'),modes=[];const shotStyle='.pv-header,.tg-widget,.skip-link{visibility:hidden!important}';
 for(let i=0;i<3;i++){
  await tabs.nth(i).click();await p.waitForTimeout(1000);assert.equal(await tabs.nth(i).getAttribute('aria-selected'),'true');
  const cw=await p.locator('.lv-evidence-canvas').evaluate(e=>e.clientWidth),bw=await p.locator('.lv-source-button').evaluate(e=>e.getBoundingClientRect().width);assert.ok(bw>cw*.75,'source action uses the width');
  if(i===1&&width>1100){const d=await p.locator('.lv-date-comparison').boundingBox(),a=await p.locator('.lv-evidence-alert').boundingBox();assert.ok(a.x>d.x+d.width-1&&Math.abs(a.y-d.y)<2,'uncertainty notice to the right of dates')}
  if(i===2&&width>600){const cards=await p.locator('.lv-demo-answer>.lv-reading').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width}}));assert.ok(cards[1].x>cards[0].x&&Math.abs(cards[1].y-cards[0].y)<2,'source excerpts side by side')}
  const con=await contrast(p);assert.deepEqual(con.bad,[]);modes.push(con);
  await p.locator('.lv-value').screenshot({path:out+'/sources-mode-'+i+'-'+width+'.png',style:shotStyle});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'source page overflow');
 }
 await tabs.first().click();await p.keyboard.press('ArrowRight');assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');await p.locator('.lv-source-button').click();assert.ok(await p.locator('.lv-source-excerpt').isVisible());await p.waitForTimeout(600);assert.deepEqual((await contrast(p)).bad,[]);
 const ai=p.locator('.lt-navigation [data-chapter]').first();await ai.click();await p.locator('#lt-panel .lc-ai-tools').waitFor();assert.equal(await p.locator('#lt-panel .lc-ai-tools img').count(),4);assert.deepEqual(await p.locator('#lt-panel .lc-ai-tools img').evaluateAll(es=>es.map(e=>e.getAttribute('src'))),['/connectors/sharepoint.svg','/connectors/onedrive.svg','/connectors/pennylane.png','/connectors/gmail.svg']);
 assert.ok(await p.locator('#lt-panel .lc-ai-tools img').evaluateAll(es=>es.every(e=>e.complete&&e.naturalWidth>0)));await p.locator('.lt-tour-stage').screenshot({path:out+'/ia-logos-'+width+'.png',style:shotStyle});
 await p.locator('.lt-navigation [data-chapter]').nth(2).click();await p.locator('.lt-navigation [data-chapter]').first().click();await p.locator('#lt-panel .lc-ai-tools').waitFor();assert.equal(await p.locator('#lt-panel .lc-ai-tools img').count(),4,'logos survive chapter transitions');
 await p.locator('.lt-footer-utilities').scrollIntoViewIfNeeded();await p.waitForTimeout(500);const qr=p.locator('.lt-footer-mobile img'),caption=p.locator('.lt-footer-mobile>span');assert.equal(await qr.evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');assert.equal(await caption.evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');assert.equal(await qr.evaluate(e=>getComputedStyle(e).paddingTop),'0px');
 const qb=await qr.boundingBox(),gb=await p.locator('.lt-footer-utilities .lt-footer-guide').boundingBox();assert.ok(gb.y>=qb.y&&gb.y<qb.y+qb.height/2,'guide raised alongside the QR');await p.locator('.lt-footer-utilities').screenshot({path:out+'/footer-qr-'+width+'.png',style:shotStyle});
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none');await p.emulateMedia({colorScheme:'dark'});assert.equal(await p.locator('.pv-home').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(239, 239, 239)');
 assert.deepEqual(errors,[]);results.push({width,modes,marqueePreserved:true,officialLogoAssets:true,logosPersist:true,grayNavigation:true,qrBordersRemoved:true,guideRaised:true,errors});await c.close();
}}finally{await b.close();server?.close()}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));console.log(JSON.stringify({origin,results}));
