import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/grain-landing-release/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/grain-landing-qa';await mkdir(out,{recursive:true});
const types={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let path=new URL(req.url,'http://localhost').pathname;if(path==='/')path='/index.html';if(path==='/demo')path='/_workspace.html';let file=resolve(root,'.'+path);if(!file.startsWith(root))return res.writeHead(404).end();try{if((await stat(file)).isDirectory())file=join(file,'index.html')}catch{if(!extname(file))file+='.html'}try{const bytes=await readFile(file);if(!res.destroyed)res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(bytes)}catch{if(!res.headersSent&&!res.destroyed)res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{for(const width of (process.env.TACIVORA_QA_WIDTHS||'1440,768,390').split(',').map(Number)){
 const c=await browser.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
 await p.goto(origin);await p.locator('.lv-evidence-canvas').waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1000);
 const color=s=>p.locator(s).first().evaluate(e=>getComputedStyle(e).backgroundColor);
 assert.equal(await color('.pv-home'),'rgb(239, 239, 239)');
 const heroBg=await p.locator('.pv-hero').evaluate(e=>getComputedStyle(e).backgroundImage),footerBg=await p.locator('.lt-footer-frame').evaluate(e=>getComputedStyle(e).backgroundImage);assert.equal(heroBg,footerBg);assert.match(heroBg,/feTurbulence/);
 assert.equal(await color('.pv-footer'),'rgb(255, 255, 255)');assert.equal(await color('.pv-offer'),'rgb(255, 255, 255)');
 assert.equal(await color('.lv-value'),'rgb(255, 255, 255)');assert.equal(await color('.lm-stage'),'rgb(255, 255, 255)');assert.equal(await color('.lm-team'),'rgb(243, 243, 241)');assert.equal(await color('.lv-evidence-canvas'),'rgb(243, 243, 241)');
 assert.ok((await p.locator('.lm-team .lm-project').evaluateAll(es=>es.map(e=>getComputedStyle(e).backgroundColor))).every(c=>c==='rgb(255, 255, 255)'));
 assert.ok(await p.locator('.lv-security').isHidden());assert.equal(await p.locator('.rf-transition').count(),0);assert.equal(await p.locator('.lt-card-picture>img').count(),4);assert.equal(await p.locator('.pv-gallery-slide img').count(),7);
 assert.match(await p.locator('.lt-card-interface>img').getAttribute('src'),/mobile-light/);assert.equal(await p.locator('.lt-card-knowledge img').count(),0);
 const shotStyle='.pv-header,.tg-widget,.skip-link{visibility:hidden!important}';
 await p.locator('.pv-hero').screenshot({path:out+'/hero-'+width+'.png',animations:'disabled'});
 for(const s of ['.pv-flow','.product-suite','.pv-offer','.lt-footer-frame']){await p.locator(s).scrollIntoViewIfNeeded();await p.waitForTimeout(1000);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),s+' overflow');await p.locator(s).screenshot({path:out+'/'+s.slice(1)+'-'+width+'.png',style:shotStyle})}
 for(let i=0;i<4;i++){const tab=p.locator('.lt-navigation [data-chapter]').nth(i);await tab.click();await p.waitForTimeout(800);assert.equal(await tab.getAttribute('aria-pressed'),'true');assert.equal(await p.locator('.lt-panel .lt-chapter-copy h3').evaluate(e=>getComputedStyle(e).color),'rgb(36, 39, 44)');await p.locator('.lt-tour-stage').screenshot({path:out+'/chapter-'+i+'-'+width+'.png',style:shotStyle});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'chapter overflow')}
 for(let i=0;i<3;i++){await p.locator('.lv-tabs [role=tab]').nth(i).click();assert.equal(await p.locator('.lv-tabs [role=tab]').nth(i).getAttribute('aria-selected'),'true');await p.waitForFunction(()=>getComputedStyle(document.querySelector('.lv-tabs [aria-selected=true]')).backgroundColor==='rgb(0, 71, 255)');assert.equal(await color('.lv-tabs [aria-selected=true]'),'rgb(0, 71, 255)')}
 await p.locator('.lv-source-button').click();assert.ok(await p.locator('.lv-source-excerpt').isVisible());
 await p.locator('.lm-source').first().click();assert.ok(await p.locator('.lm-passages').isVisible());await p.locator('.lm-passages button').press('Escape');assert.ok(await p.locator('.lm-passages').isHidden());
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 await p.emulateMedia({colorScheme:'dark'});assert.equal(await color('.pv-home'),'rgb(239, 239, 239)');
 await p.goto(origin+'/demo');await p.locator('.tc-workbench').waitFor();assert.equal(await p.locator('link[href*="landing-grain"]').count(),0);
 assert.deepEqual(errors,[]);results.push({width,main:'#EFEFEF',inset:'#F3F3F1',sameGrainGradient:true,whiteFooter:true,whiteTrial:true,sharedDossiersInverted:true,securitySectionHidden:true,chapters:4,screenshots:7,sources:true,reducedMotion:true,softwareUntouched:true,errors});await c.close();
 }}finally{await browser.close();server?.close()}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));console.log(JSON.stringify({origin,results}));
