import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const out='artifacts/compliance-2026-12-04/footprint';await mkdir(out,{recursive:true});
const origin=process.env.TACIVORA_TEST_ROOT||'https://www.tacivora.com';
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{
 for(const route of ['/','/demo','/connexion','/inscription','/confidentialite']){
  const context=await browser.newContext(),page=await context.newPage(),hosts=new Set(),trackers=new Set(),errors=[];
  page.on('request',req=>{const u=new URL(req.url());if(u.protocol==='https:'){hosts.add(u.hostname);if(/google-analytics|googletagmanager|facebook\.net|hotjar|mixpanel|segment\.(com|io)|clarity\.ms|doubleclick|cloudflareinsights/.test(u.hostname))trackers.add(u.hostname);}});
  page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(origin+route,{waitUntil:'domcontentloaded'});await page.waitForTimeout(3000);
  const cookies=(await context.cookies()).map(c=>({name:c.name,domain:c.domain,httpOnly:c.httpOnly,secure:c.secure,sameSite:c.sameSite,lifetimeSeconds:c.expires<0?null:Math.max(0,Math.round(c.expires-Date.now()/1000))}));
  const storage=await page.evaluate(()=>({local:Object.keys(localStorage).sort(),session:Object.keys(sessionStorage).sort()}));
  results.push({route,status:response.status(),hosts:[...hosts].sort(),trackers:[...trackers],cookies,storage,errors});
  await context.close();
 }
}finally{await browser.close()}
const report={checkedAt:new Date().toISOString(),origin,scope:'Fresh browsers; no account or form submission; cookie/storage names only, never values. Does not assess supplier dashboard tracking.',results};
await writeFile(out+'/checks.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
assert.ok(results.every(r=>r.status===200),'all public routes load');
assert.ok(results.every(r=>!r.trackers.length),'no known optional analytics or advertising hosts');
assert.ok(results.every(r=>!r.errors.length),'no page errors');
