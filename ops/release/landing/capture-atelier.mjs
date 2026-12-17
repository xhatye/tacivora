#!/usr/bin/env node
// Render exact public demo assets in new browser contexts without contacting any service.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile,mkdir,realpath,writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {extname,resolve,sep} from 'node:path';

const {values}=parseArgs({options:{
  pages:{type:'string'},output:{type:'string'},'shell-sha256':{type:'string'},'tool-root':{type:'string'},
}});
if(!values.pages||!values.output||!values['shell-sha256']||!/^[a-f0-9]{64}$/.test(values['shell-sha256'])){
  throw Error('Usage: node ops/release/landing/capture-atelier.mjs --pages REVIEWED_PAGES_TREE --output NEW_DIRECTORY --shell-sha256 CHECKSUM');
}
const root=await realpath(values.pages), output=resolve(values.output);
const parent=await realpath(resolve(output,'..'));
if(parent===root||parent.startsWith(root+sep))throw Error('Output must not be inside the reviewed Pages tree.');
const shellPath=await realpath(resolve(root,'_demo-vat-dec16.html'));
assert.equal(shellPath,resolve(root,'_demo-vat-dec16.html'),'Demo shell must not be a symlink.');
const shell=await readFile(shellPath);
const sha256=data=>createHash('sha256').update(data).digest('hex');
assert.equal(sha256(shell),values['shell-sha256'],'Expected exact reviewed demo shell checksum.');
// When stored in ops/release/landing/, default to the repository lockfile.
const tools=values['tool-root']??fileURLToPath(new URL('../../../',import.meta.url));
const require=createRequire(resolve(tools,'package.json'));
const lock=JSON.parse(await readFile(resolve(tools,'package-lock.json'),'utf8'));
const pinned=lock.packages?.['node_modules/playwright']?.version;
assert.ok(typeof pinned==='string'&&/^\d+\.\d+\.\d+$/.test(pinned),'Playwright must be pinned in package-lock.json.');
assert.equal(require('playwright/package.json').version,pinned,'Run npm ci with the checked-in lockfile.');
const {chromium}=require('playwright');
const ffmpeg=execFileSync('ffmpeg',['-version'],{encoding:'utf8'}).split(/\s/)[2];
const chromiumPath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css',
 '.json':'application/json','.png':'image/png','.webp':'image/webp','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    if(req.method!=='GET'||path.startsWith('/api/'))return res.writeHead(404).end();
    if(path==='/demo'||path==='/demo/')return res.writeHead(200,{'Content-Type':mime['.html']}).end(shell);
    const file=await realpath(resolve(root,'.'+path));
    if(!file.startsWith(root+sep)||!Object.hasOwn(mime,extname(file)))return res.writeHead(404).end();
    const contents=await readFile(file);
    return res.writeHead(200,{'Content-Type':mime[extname(file)]}).end(contents);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
const seed='2026-12-17T09:00:00Z';
const images=[];
try{
 browser=await chromium.launch({headless:true,
   ...(chromiumPath?{executablePath:chromiumPath}:{}),
   ignoreDefaultArgs:['--disable-dev-shm-usage'],
   args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-gpu-compositing','--renderer-process-limit=1','--no-zygote']});
 for(const [kind,width,height,file] of [
  ['dossier',1320,880,'ecran-atelier-dossier-20261217.webp'],
  ['dossier-mobile',390,817,'ecran-atelier-mobile-20261217.webp'],
  ['tva',390,817,'ecran-atelier-tva-20261217.webp'],
 ]){
  const route=kind==='tva'?'/demo/?vue=tva&reprise=demo-vat-atelier':'/demo/';
  const context=await browser.newContext({viewport:{width,height},colorScheme:'dark',reducedMotion:'reduce',
   timezoneId:'Europe/Paris',deviceScaleFactor:1,serviceWorkers:'block'});
  const page=await context.newPage();
  const external=[],errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await context.route('**/*',request=>{
    const url=new URL(request.request().url());
    if(url.origin!==origin||request.request().method()!=='GET'||url.pathname.startsWith('/api/')){
      external.push(url.origin+url.pathname);
      return request.abort();
    }
    return request.continue();
  });
  await context.addInitScript(()=>{
    sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');
    localStorage.setItem('tacivora:workspace-theme','dark');
    localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
    localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
  });
  await page.clock.setFixedTime(new Date(seed));
  try{
    await page.goto(origin+route,{waitUntil:'domcontentloaded'});
    await page.locator('.app-shell[data-theme="dark"]').waitFor({timeout:18000});
    const cookieNotice=page.getByRole('button',{name:'Compris',exact:true});
    await cookieNotice.waitFor({timeout:3000}).catch(error=>{if(error.name!=='TimeoutError')throw error;});
    if(await cookieNotice.isVisible())await cookieNotice.click();
    await cookieNotice.waitFor({state:'hidden',timeout:3000});
    assert.match(await page.locator('.workspace-footer').textContent(),/Données fictives/);
    if(kind!=='tva'){
      const side=page.locator('#workspace-sidebar');
      const menu=page.getByRole('button',{name:'Ouvrir la navigation',exact:true});
      if(await menu.isVisible())await menu.click();
      await side.getByRole('button',{name:'Dossiers clients',exact:true}).click();
      const dossier=page.locator('.desk-client-library').getByRole('button',{name:/Atelier Lumière/});
      assert.equal(await dossier.count(),1);
      await dossier.click();
      await page.getByRole('heading',{name:'Atelier Lumière',exact:true}).waitFor();
      await page.getByRole('heading',{name:'Brief de reprise',exact:true}).waitFor();
      assert.equal(await page.locator('.topbar .search-trigger').count(),0);
    }else{
      const detail=page.getByRole('region',{name:'Détail de la reprise TVA'});
      await detail.getByRole('heading',{name:'Atelier Lumière',exact:true}).waitFor();
      await detail.getByRole('heading',{name:'Brief de reprise',exact:true}).waitFor();
      await page.locator('.vd-list').getByRole('button',{name:'Ouvrir Atelier Lumière',exact:true}).click();
      await detail.scrollIntoViewIfNeeded();
      await page.evaluate(()=>document.getElementById('vat-desk-detail').scrollIntoView({block:'start',behavior:'instant'}));
      assert.match(await detail.textContent(),/Relancer Julie/);
    }
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await cookieNotice.isVisible(),false);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    assert.equal(await page.locator('dialog[open]').count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),true);
    const png=await page.screenshot({fullPage:false,animations:'disabled',caret:'hide'});
    // Only re-encode genuine browser pixels; no overlays or mock application artwork.
    const webp=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-i','pipe:0',
      '-c:v','libwebp','-quality','90','-compression_level','6','-frames:v','1','-f','webp','pipe:1'],{input:png,maxBuffer:4*1024*1024});
    images.push({file,width,height,route,sha256:sha256(webp),bytes:webp.length,webp});
  }finally{await context.close();}
 }
 await mkdir(output);
 for(const {file,webp} of images)await writeFile(resolve(output,file),webp,{flag:'wx'});
 const manifest={
   scenario:'Atelier Lumière · public fictional Cabinet Horizon demo, isolated browser profiles',
   shellSHA256:sha256(shell),fixedTime:seed,externalRequests:0,privateData:false,
   toolchain:{playwright:pinned,chromium:browser.version(),ffmpeg},
   assets:images.map(({webp,...metadata})=>metadata),
 };
 await writeFile(resolve(output,'capture.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify(manifest));
}finally{
 try{await browser?.close();}finally{await new Promise(r=>server.close(r));}
}
