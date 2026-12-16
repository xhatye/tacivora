import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {PDFDocument} from 'pdf-lib';

// Run after npm run build, against a local build with no Clerk publishable key.
// TACIVORA_BUILD_DIR may point to a workspace-only Vite build instead.
const root=resolve(process.env.TACIVORA_BUILD_DIR||'dist');
const manifest=JSON.parse(await readFile(resolve(root,'.vite/manifest.json'),'utf8'));
const demo=manifest['src/demo.ts'].file;
const pdfChunk=Object.values(manifest).find(entry=>entry.src?.endsWith('/pdf-lib/es/index.js'))?.file;
const workspace=await readFile(resolve(root,'workspace.html')).then(()=>'/workspace.html',()=>'/demo/index.html');
const origin='https://tacivora.test';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
try{
 for(const mode of ['persistent','blocked-getters','blocked-writes','quota']){
  const context=await browser.newContext({viewport:{width:1440,height:940},locale:'fr-FR',timezoneId:'Europe/Paris',serviceWorkers:'block',reducedMotion:'reduce'});
  const loaded=[],errors=[],external=[];
  try{
   await context.route('**/*',async route=>{
    const url=new URL(route.request().url()), request=route.request();
    if(url.origin!==origin||request.method()!=='GET'){external.push(url.origin+url.pathname);return route.abort()}
    if(url.pathname.startsWith('/api/'))return route.fulfill({status:404,json:{error:'No services in offline QA.'}});
    const file=resolve(root,'.'+(['/demo','/demo/'].includes(url.pathname)?workspace:url.pathname));
    if(!file.startsWith(root+sep))return route.abort();
    return readFile(file).then(buf=>{loaded.push(url.pathname.slice(1));return route.fulfill({body:buf,contentType:mime[extname(file)]||'application/octet-stream'})},()=>route.fulfill({status:404,body:''}));
   });
   await context.addInitScript(mode=>{
    if(mode==='blocked-getters'){
     for(const area of ['localStorage','sessionStorage'])Object.defineProperty(window,area,{configurable:true,get(){throw new DOMException('Storage blocked by test','SecurityError')}});
    }else if(mode!=='persistent'){
     const set=Storage.prototype.setItem;
     Storage.prototype.setItem=function(key,value){
      if(this===localStorage&&key==='tacivora:fictional-demo:v1')throw new DOMException('Storage write refused by test',mode==='quota'?'QuotaExceededError':'SecurityError');
      return set.call(this,key,value);
     };
    }
   },mode);
   const p=await context.newPage();p.on('pageerror',error=>errors.push(error.message));
   const closeCookieAndVisit=async()=>{
    await p.locator('.home-search-greeting h1').waitFor();
    const cookie=p.getByRole('button',{name:'Compris',exact:true});
    await Promise.race([cookie.waitFor(),p.locator('.gt-close').waitFor()]).catch(()=>{});
    if(await cookie.isVisible())await cookie.click();
    const guide=p.locator('.gt-close');await guide.waitFor();await guide.click();
   };
   await p.goto(origin+'/demo');await closeCookieAndVisit();
   const footer=p.locator('.workspace-footer');
   assert.match(await footer.innerText(),mode==='blocked-getters'?/temporaires, perdues au rechargement/:/sauvegardées sur cet appareil/);
   assert.ok(loaded.includes(demo));
   // Exercise real export controls. Use the same module the UI loaded for
   // creating a closed point, so the open-only condition is tested.
   const readState=()=>p.evaluate(async file=>(await import('/'+file)).demoRequest('/state','GET'),demo);
   const experiment=await p.evaluate(async([file,mode])=>{
    const {demoRequest:req}=await import('/'+file);
    if(mode==='quota'){
     try{await req('/clients/client-atelier/tasks','POST',{title:'Fictive, ne doit pas survivre.'});return false}
     catch(error){return error.message}
    }
    const a=await req('/clients/client-atelier/points','POST',{title:'Point fictif encore ouvert'});
    const b=await req('/clients/client-atelier/points','POST',{title:'Point fictif déjà clos'});
    await req('/points/'+b.id,'PATCH',{version:b.version,status:'closed'});
    return {open:a.id,closed:b.id};
   },[demo,mode]);
   if(mode==='quota'){
    assert.match(experiment,/stockage de cet appareil est plein/);
    const snapshot=await readState();
    assert.ok(!snapshot.tasks.some(task=>task.title==='Fictive, ne doit pas survivre.'));
    assert.ok(!snapshot.demoTemporary);
   }else{
    await p.getByRole('button',{name:'Dossiers clients',exact:true}).first().click();
    await p.locator('button.tw-td-title').filter({hasText:'Atelier Lumière'}).first().click();
    const menu=p.locator('details').filter({has:p.locator('summary',{hasText:'Exporter'})});
    const download=async label=>{
     await menu.locator('summary').click();
     const [d]=await Promise.all([p.waitForEvent('download'),menu.getByRole('button',{name:label,exact:true}).click()]);
     assert.match(d.suggestedFilename(),/^tacivora-client-atelier\.(md|json|pdf)$/);
     return readFile(await d.path());
    };
    const markdown=(await download('Markdown')).toString('utf8');
    assert.match(markdown,/## Points ouverts/);
    assert.match(markdown,/^- Point fictif encore ouvert$/m);
    assert.doesNotMatch(markdown,/Point fictif déjà clos/);
    const json=JSON.parse(await download('JSON'));
    assert.equal(json.client,'Atelier Lumière');
    assert.ok(json.points.some(point=>point.id===experiment.open));
    assert.ok(!json.points.some(point=>point.id===experiment.closed));
    if(pdfChunk)assert.ok(!loaded.includes(pdfChunk),'Do not request PDF writer for Markdown/JSON');
    const pdf=await PDFDocument.load(await download('PDF'));
    assert.ok(pdf.getPageCount()>0);
    if(pdfChunk)assert.ok(loaded.includes(pdfChunk));
    const saved=await readState();
    assert.equal(Boolean(saved.demoTemporary),mode!=='persistent');
    assert.ok(saved.points.some(point=>point.id===experiment.open));
    await p.reload();await p.locator('.home-search-greeting h1').waitFor();
    const after=await readState();
    assert.equal(after.points.some(point=>point.id===experiment.open),mode==='persistent');
   }
   assert.deepEqual(errors,[]);
   assert.deepEqual(external,[]);
   console.log('Demo storage and exports:',mode,'passed');
  }finally{await context.close()}
 }
}finally{await browser.close()}
