import assert from 'node:assert/strict';
import {mkdir,writeFile,readdir,readFile} from 'node:fs/promises';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const origin=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:5182';
const folder=process.env.TACIVORA_QA_DIR||'artifacts/blue-landing-qa';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
const results=[];
try{
 for(const width of [1440,390]){
  const c=await browser.newContext({viewport:{width,height:1000}}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await c.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})));
  await p.goto(origin);await p.locator('.product-suite').waitFor();await p.evaluate(()=>document.fonts.ready);
  for(const selector of ['.pv-hero','.pv-offer','.pv-footer']){
   const el=p.locator(selector);await el.scrollIntoViewIfNeeded();
   await p.waitForTimeout(1000);
   assert.equal(await el.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 71, 255)',selector);
   await el.screenshot({path:folder+'/'+selector.slice(1)+'-'+width+'.png'});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),selector+' overflow');
  }
  assert.equal(await p.locator('.pv-offer h2').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
  assert.equal(await p.locator('.pv-footer .brand').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
  assert.equal(await p.locator('.lt-footer-frame').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 71, 255)');
  assert.equal(await p.locator('.lt-footer-introduction').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
  assert.equal(await p.locator('.pv-footer .pv-socials a').first().evaluate(e=>getComputedStyle(e,'::after').color),'rgb(255, 255, 255)');
  for(const s of ['.product-suite .lv-value','.product-suite .lm-team','.product-suite .lm-stage'])assert.equal(await p.locator(s).evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await p.locator('.lt-card-picture>img').count(),4);
  assert.equal(await p.locator('.lt-navigation [data-chapter]').count(),4);
  assert.equal(await p.locator('.pv-offer .pv-gallery-slide img').count(),7);
  await p.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await p.locator('.lv-logo-track').first().evaluate(e=>getComputedStyle(e).animationName),'none');
  await p.goto(origin+'/demo');await p.locator('.pv-home').waitFor({state:'detached'});
  assert.equal(await p.locator('link[href*="landing-blue.css"]').count(),0,'Software shell untouched');
  assert.deepEqual(errors,[]);results.push({width,blueSurfaces:3,neutralProductCards:3,photos:4,chapters:4,screenshots:7,reducedMotion:true,errors});await c.close();
 }
}finally{await browser.close()}
// Every baseline file other than the homepage must be byte-identical.
const base='artifacts/onboarding-simple-release/site',out='artifacts/blue-landing-release/site';let unchanged=0;
async function compare(dir){for(const e of await readdir(dir,{withFileTypes:true})){const file=join(dir,e.name);if(e.isDirectory())await compare(file);else{const name=relative(base,file);if(name==='index.html')continue;const hash=b=>createHash('sha256').update(b).digest('hex');assert.equal(hash(await readFile(file)),hash(await readFile(join(out,name))),name+' changed');unchanged++}}}
await compare(base);
await writeFile(folder+'/blue-checks.json',JSON.stringify({origin,unchangedBaselineFiles:unchanged,results},null,2));
console.log(JSON.stringify({origin,unchangedBaselineFiles:unchanged,results}));
