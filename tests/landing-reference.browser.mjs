import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,readdir,stat} from 'node:fs/promises';
import {resolve,extname,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const root=resolve('artifacts/reference-landing-release/site'),out=process.env.TACIVORA_QA_DIR||'artifacts/reference-landing-qa';await mkdir(out,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.mp4':'video/mp4'};
const server=process.env.TACIVORA_TEST_ROOT?null:createServer(async(req,res)=>{let p=new URL(req.url,'http://localhost').pathname;if(p==='/')p='/index.html';let f=resolve(root,'.'+p);if(!f.startsWith(root))return res.writeHead(404).end();try{if((await stat(f)).isDirectory())f=join(f,'index.html')}catch{if(!extname(f))f+='.html'}try{const bytes=await readFile(f);if(!res.destroyed)res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'}).end(bytes)}catch{if(!res.headersSent&&!res.destroyed)res.writeHead(404).end()}});
if(server)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{for(const width of [1440,768,390]){
 const c=await browser.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[],failed=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===origin)failed.push(r.status()+' '+r.url())});
 await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
 await p.goto(origin);await p.locator('.reference-landing').waitFor();await p.evaluate(()=>document.fonts.ready);
 await writeFile(out+'/layout-'+width+'.json',JSON.stringify(await p.locator('#pv-main').evaluate(e=>[...e.children].filter(c=>c.getBoundingClientRect().height>0).map(c=>({class:c.className,id:c.id,height:Math.round(c.getBoundingClientRect().height),heading:c.querySelector('h2')?.textContent}))),null,2));
 assert.match(await p.locator('.pv-hero h1').innerText(),/connaissances\s+et/);await p.screenshot({path:out+'/hero-'+width+'.png'});
 for(const phase of [0,1,2]){await p.locator('.rf-transition').evaluate((e,i)=>scrollTo(0,e.offsetTop+(e.offsetHeight-innerHeight)*(i+.2)/3),phase);await p.waitForTimeout(300);assert.equal(await p.locator('.rf-transition').getAttribute('data-phase'),String(phase));await p.screenshot({path:out+'/story-'+phase+'-'+width+'.png'})}
 await p.locator('.rf-story-steps button').first().click();assert.equal(await p.locator('.rf-transition').getAttribute('data-phase'),'0');
 assert.equal(await p.locator('.lt-card-picture>img').count(),4);assert.equal(await p.locator('.lt-navigation [data-chapter]').count(),4);assert.equal(await p.locator('.pv-gallery-slide img').count(),7);assert.equal(await p.locator('.lv-logo-row').count(),2);
 for(const s of ['.lv-value','.rf-review','.rf-task','.lm-stage','.lm-team','.lt-tour-stage','.lv-security','.pv-offer','.pv-footer']){await p.locator(s).scrollIntoViewIfNeeded();await p.waitForTimeout(700);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),s+' overflow');await p.locator(s).screenshot({path:out+'/'+s.slice(1)+'-'+width+'.png'})}
 await p.locator('.lv-motion-toggle').click();assert.equal(await p.locator('.lv-motion-toggle').getAttribute('aria-pressed'),'true');await p.locator('.lv-tabs button').nth(1).click();assert.equal(await p.locator('.lv-tabs button').nth(1).getAttribute('aria-selected'),'true');await p.locator('.lv-tabs button').nth(1).press('ArrowRight');assert.equal(await p.locator('.lv-tabs button').nth(2).getAttribute('aria-selected'),'true');await p.locator('.lv-source-button').click();assert.ok(await p.locator('.lv-source-excerpt').isVisible());
 await p.locator('[data-review]').click();assert.ok(await p.locator('.rf-review-confirmation').isVisible());await p.locator('[data-assign]').click();assert.ok(await p.locator('.rf-assignment-result').isVisible());
 await p.locator('.lm-stage').scrollIntoViewIfNeeded();await p.waitForTimeout(5400);assert.equal(await p.locator('.lm-stage').getAttribute('data-phase'),'3');await p.locator('.lm-source').first().click();assert.ok(await p.locator('.lm-passages').isVisible());await p.locator('.lm-passages button').press('Escape');assert.ok(await p.locator('.lm-passages').isHidden());
 for(let i=0;i<4;i++){await p.locator('.lt-navigation [data-chapter]').nth(i).click();assert.equal(await p.locator('.lt-tour-stage').getAttribute('data-position'),String(i+1));await p.waitForTimeout(600)}
 await p.locator('.rf-photo-button').first().click();assert.equal(await p.locator('.lt-tour-stage').getAttribute('data-position'),'4');
 await p.locator('.pv-header .pv-menu-trigger').click();await p.waitForTimeout(300);const menu=await p.locator('#pv-navigation-panel').isVisible();assert.ok(menu,'menu opens');await p.keyboard.press('Escape');
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.rf-transition').getAttribute('data-phase'),'2');assert.equal(await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 await p.locator('.rf-transition').scrollIntoViewIfNeeded();await p.screenshot({path:out+'/reduced-'+width+'.png'});
 const missing=await p.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src));assert.deepEqual(missing,[]);
 await p.locator('.pv-header a[href="/demo"]').click();await p.locator('.pv-home').waitFor({state:'detached'});assert.equal(await p.locator('link[href*="landing-reference"]').count(),0);
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);results.push({width,scrollPhases:3,features:3,matrixSources:true,chapterControls:4,menu,photos:4,screenshots:7,reducedMotion:true,errors});await c.close();
 }
}finally{await browser.close();server?.close()}
const base='artifacts/blue-landing-release/site',changed=new Set(['index.html','landing-tour.js','landing-matrix.js','landing-value.js']);let preserved=0;
async function compare(d){for(const e of await readdir(d,{withFileTypes:true})){const f=join(d,e.name);if(e.isDirectory())await compare(f);else{const name=relative(base,f).replaceAll('\\','/');if(changed.has(name))continue;const hash=b=>createHash('sha256').update(b).digest('hex');assert.equal(hash(await readFile(f)),hash(await readFile(join(root,name))),name+' changed');preserved++}}}
await compare(base);await writeFile(out+'/checks.json',JSON.stringify({origin,preservedBaselineFiles:preserved,results},null,2));console.log(JSON.stringify({origin,preservedBaselineFiles:preserved,results}));
