import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile,stat,mkdir } from 'node:fs/promises';
import { resolve,extname,join,sep } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('artifacts/staging-release/site'),baseline=resolve('site-baseline');
const headerText=await readFile(join(root,'_headers'),'utf8');
const headers=Object.fromEntries(headerText.split('\n').filter(l=>/^  [^:]+:/.test(l)).map(l=>{const i=l.indexOf(':');return [l.slice(2,i),l.slice(i+1).trim()]}));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff','.mp4':'video/mp4','.webm':'video/webm','.ico':'image/x-icon'};
async function server(dir){const s=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');let path=resolve(dir,'.'+decodeURIComponent(url.pathname));
 if(path!==dir&&!path.startsWith(dir+sep))throw Error('bad path');
 if(url.pathname==='/')path=join(dir,'index.html');
 else if(url.pathname==='/demo'||url.pathname==='/demo/')path=join(dir,'_workspace.html');
 else if(!extname(path)) {try{if((await stat(path)).isDirectory())path=join(path,'index.html')}catch{path+='.html'}}
 const body=await readFile(path);res.writeHead(200,{...headers,'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(body);
 }catch{res.writeHead(404,headers);res.end('Not found')}});await new Promise(r=>s.listen(0,'127.0.0.1',r));return s;}
const candidate=await server(root),old=await server(baseline);
const origin=s=>'http://127.0.0.1:'+s.address().port;
const browser=await chromium.launch({headless:true});
await mkdir('artifacts/landing-review',{recursive:true});
try {
 for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
   const sizes={};
   for(const [label,s] of [['baseline',old],['candidate',candidate]]){
     const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
     await ctx.route('**/*',r=>r.request().url().startsWith(origin(s)+'/')?r.continue():r.abort());
     const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
     await page.goto(origin(s)+'/',{waitUntil:'domcontentloaded'});
     await page.locator(label==='candidate'?'[data-yc-ready="v1"] .product-suite':'[data-story-enhanced] + .lt-tour').waitFor({state:'attached',timeout:20000}).catch(async e=>{if(label==='baseline')await page.locator('.product-suite').waitFor({state:'attached',timeout:10000});else throw e});
     await page.evaluate(()=>document.fonts.ready);
     const metrics=await page.evaluate(()=>({height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,viewport:innerWidth}));
     sizes[label]=metrics.height;
     if(label==='candidate'){
       assert.equal(await page.locator('.pv-hero h1').textContent(),'Transmettez vos dossiers clients sans perdre les consignes essentielles.');
       assert.equal(await page.locator('.yc-trust').count(),1);
       assert.equal(await page.locator('.yc-step').count(),3);
       assert.equal(await page.locator('.yc-cases a').count(),3);
       assert.equal(await page.locator('.pv-hero a[href="/demo"]').textContent().then(x=>x.trim()),'Essayer la démo');
       assert.equal(await page.locator('.pv-hero a[href="/demo"]').isVisible(),true);
       assert.equal(await page.locator('.pv-hero h1').isVisible(),true);
       assert.equal(await page.locator('.yc-details').getAttribute('open'),null);
       assert.equal(await page.locator('.lv-security').isVisible(),false);
       assert.equal(await page.locator('.pv-offer').isVisible(),false);
       assert.equal(await page.locator('.pv-final .yc-price a').getAttribute('href'),'/tarifs');
       assert.ok(metrics.width<=metrics.viewport+2,'Horizontal overflow: '+JSON.stringify(metrics));
       await page.screenshot({path:'artifacts/landing-review/'+name+'-hero.png'});
       await page.screenshot({path:'artifacts/landing-review/'+name+'-full.png',fullPage:true});
       await page.locator('.yc-details>summary').click();
       await page.locator('.lt-chapters button').first().waitFor({state:'visible'});
       await page.locator('.lt-chapters button').nth(1).click();
       assert.equal(await page.locator('.lt-chapters button').nth(1).getAttribute('aria-pressed'),'true');
       await page.locator('.yc-details>summary').click();
       assert.equal(await page.locator('.yc-details').getAttribute('open'),null);
       for(const path of ['/demo','/tarifs','/securite','/decouvrir?cas=depart'])assert.equal((await ctx.request.get(origin(s)+path)).status(),200,path);
       assert.deepEqual(errors,[],'Candidate page errors');
     }
     await ctx.close();
   }
   assert.ok(sizes.candidate<sizes.baseline,'Homepage not shortened '+JSON.stringify(sizes));
   console.log(name+' height '+sizes.baseline+' -> '+sizes.candidate+' px ('+Math.round((1-sizes.candidate/sizes.baseline)*100)+'% shorter)');
 }
}finally{await browser.close();await Promise.all([candidate,old].map(s=>new Promise(r=>s.close(r))));}
