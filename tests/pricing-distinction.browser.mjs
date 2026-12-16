import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/pricing-distinction-release/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/pricing-distinction-qa';await mkdir(out,{recursive:true});
const types={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let path=new URL(req.url,'http://localhost').pathname;if(path==='/')path='/index.html';let file=resolve(root,'.'+path);if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory()){try{await stat(join(file,'index.html'));file=join(file,'index.html')}catch{file+='.html'}}}catch{if(!extname(file))file+='.html'}try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(bytes)}catch{if(!res.headersSent)res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
async function contrast(p){return p.locator('.pricing-offers').evaluate(main=>{
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),blend=(a,b)=>{const t=a[3]??1;return [0,1,2].map(i=>a[i]*t+b[i]*(1-t))},lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0),bad=[];let min=100,checked=0;
 for(const e of main.querySelectorAll('*')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;const s=getComputedStyle(e);let chain=[],a=e;while(a){chain.unshift(a);a=a.parentElement}let bg=[255,255,255];for(const x of chain)bg=blend(rgb(getComputedStyle(x).backgroundColor),bg);const fg=blend(rgb(s.color),bg),l1=lum(fg),l2=lum(bg),r=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05),large=parseFloat(s.fontSize)>=24;min=Math.min(min,r);checked++;if(r<(large?3:4.5))bad.push({text:e.textContent,ratio:r})}return {checked,min:+min.toFixed(2),bad};
})}
try{for(const width of (process.env.TACIVORA_QA_WIDTHS||'1440,768,390').split(',').map(Number)){
 const c=await b.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
 await p.goto(origin+'/tarifs');await p.locator('.pricing-offers').waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
 const color=(sel,prop='backgroundColor')=>p.locator(sel).first().evaluate((e,prop)=>getComputedStyle(e)[prop],prop);
 assert.equal(await color('.pricing-offer:not(.pricing-offer-team)'),'rgb(255, 255, 255)');assert.equal(await color('.pricing-offer-team'),'rgb(0, 71, 255)');assert.equal(await color('.pricing-offer-team h2','color'),'rgb(255, 255, 255)');
 assert.equal(await color('.pricing-offer-team .pricing-choose'),'rgb(255, 255, 255)');assert.equal(await color('.pricing-offer-team .pricing-choose','color'),'rgb(0, 71, 255)');
 for(const [i,name] of ['essentiel','equipe'].entries()){const span=p.locator('.pricing-offer-name>span').nth(i);assert.match(await span.evaluate(e=>getComputedStyle(e,'::before').backgroundImage),new RegExp('offer-'+name+'.svg'));assert.equal(await span.locator('svg').isVisible(),false);const r=await p.request.get(origin+'/brand/offer-'+name+'.svg');assert.ok(r.ok());assert.match(await r.text(),/linearGradient/)}
 assert.match(await p.locator('.pricing-amount').first().innerText(),/149/);assert.match(await p.locator('.pricing-amount').last().innerText(),/299/);
 const normal=await contrast(p);assert.deepEqual(normal.bad,[]);
 const team=p.locator('.pricing-offer-team .pricing-choose');await team.hover();await p.waitForTimeout(250);const hover=await contrast(p);assert.deepEqual(hover.bad,[]);await team.focus();assert.equal(await color('.pricing-offer-team .pricing-choose','outlineColor'),'rgb(255, 255, 255)');
 await p.getByRole('link',{name:'Comparer les offres',exact:true}).click();await p.waitForTimeout(500);assert.ok(await p.locator('.pricing-table').isVisible());
 await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);await p.screenshot({path:out+'/tarifs-'+width+'.png'});await p.locator('.pricing-offers').screenshot({path:out+'/offres-'+width+'.png',style:'.pv-header,.tg-widget{visibility:hidden!important}'});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await p.emulateMedia({colorScheme:'dark'});assert.equal(await color('.pricing-offer-team'),'rgb(0, 71, 255)');assert.deepEqual(errors,[]);results.push({width,normal,hover,iconsLoaded:true,pricesPreserved:true,keyboardFocus:true,noOverflow:true,errors});await c.close();
}}finally{await b.close();server?.close()}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));console.log(JSON.stringify({origin,results}));
