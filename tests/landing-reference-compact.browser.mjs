import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const origin=process.env.TACIVORA_TEST_ROOT;if(!origin)throw Error('Hosted test URL required');
const out=process.env.TACIVORA_QA_DIR||'artifacts/reference-landing-compact-qa';await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{for(const [width,height]of [[320,740],[390,744],[1440,768],[768,900]]){
 const c=await b.newContext({viewport:{width,height}}),p=await c.newPage();if(process.env.TACIVORA_LOCAL_STYLES==='1')await p.route('**/landing-reference.css*',async r=>r.fulfill({contentType:'text/css',body:await readFile('public/landing-reference.css','utf8')}));await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));await p.goto(origin);await p.locator('.reference-landing').waitFor();await p.evaluate(()=>document.fonts.ready);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 const header=await p.locator('.pv-header').boundingBox();assert.ok(header.x>=0&&header.x+header.width<=width);
 await p.screenshot({path:out+`/hero-${width}x${height}.png`});
 await p.locator('.rf-transition').evaluate(e=>scrollTo(0,e.offsetTop+(e.offsetHeight-innerHeight)*.8));await p.waitForTimeout(900);
 const steps=await p.locator('.rf-story-steps').boundingBox();assert.ok(steps.y+steps.height<=height+2,JSON.stringify({width,height,steps}));await p.screenshot({path:out+`/story-${width}x${height}.png`});
 await p.locator('.lv-value').scrollIntoViewIfNeeded();await p.waitForTimeout(1000);const positions=await p.locator('.lv-scene-copy').evaluate(e=>({wall:e.querySelector('.lv-source-wall').getBoundingClientRect().top,benefits:e.querySelector('.lv-connector-benefits').getBoundingClientRect().bottom,display:getComputedStyle(e).display}));await p.locator('.lv-value').screenshot({path:out+`/sources-${width}x${height}.png`});assert.ok(positions.wall>=positions.benefits,'Connector wall overlaps copy '+JSON.stringify(positions));
 assert.match(await p.locator('.rf-section-heading h2').first().innerText(),/consignes\s+et/);
 await p.locator('.lv-value').screenshot({path:out+`/sources-${width}x${height}.png`});
 await p.locator('.lt-tour-header').scrollIntoViewIfNeeded();assert.ok(await p.locator('.lt-tour-header').isVisible());assert.equal(await p.locator('.rf-photo-navigation .lt-card').first().evaluate(e=>getComputedStyle(e).display),'block');
 await p.locator('.lt-navigation [data-chapter]').nth(1).click();await p.waitForTimeout(700);assert.equal(await p.locator('.lt-navigation [aria-pressed=true]').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 71, 255)');await p.locator('.lt-navigation').screenshot({path:out+`/chapters-${width}x${height}.png`});await p.locator('.rf-photo-navigation').scrollIntoViewIfNeeded();await p.waitForTimeout(1100);await p.locator('.rf-photo-navigation').screenshot({path:out+`/photos-${width}x${height}.png`});
 results.push({width,height,storyControlsVisible:true,sourceWallBelowText:true,noOverflow:true});await c.close();
}}finally{await b.close()}
await writeFile(out+'/checks.json',JSON.stringify({origin,results},null,2));console.log(JSON.stringify({origin,results}));
