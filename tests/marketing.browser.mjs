import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {access,mkdir,readFile,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {extname,resolve,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
import {guides} from '../src/resource-content.ts';

const online=process.env.TACIVORA_TEST_ORIGIN;
const root=resolve(process.env.TACIVORA_BUILD_DIR??'artifacts/cloudflare-marketing-redesign');
const evidence=resolve('capture/marketing-qa');
const save=process.env.TACIVORA_CAPTURE==='1';
if(save)await mkdir(evidence,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.xml':'application/xml'};
const server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const requested=resolve(root,'.'+pathname);
  if(requested!==root&&!requested.startsWith(root+sep)){res.writeHead(404).end();return;}
  const candidates=extname(requested)?[requested]:[resolve(requested,'index.html'),requested+'.html'];
  for(const file of candidates){
    try{await access(file);res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'}).end(await readFile(file));return;}catch{}
  }
  res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'}).end(await readFile(resolve(root,'404.html')));
});
if(!online)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=online??`http://127.0.0.1:${server.address().port}`;
const installed=resolve('capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe');
const safari=process.env.TACIVORA_BROWSER==='webkit';
const browser=safari?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??(existsSync(installed)?installed:undefined),args:['--ignore-certificate-errors']});
const widths=safari||process.env.TACIVORA_SMOKE==='1'?[1440,390]:[1920,1440,1280,1024,768,390,360];
const routes=['/','/tarifs','/securite','/aide','/faq','/contact','/pilote','/ressources','/decouvrir','/confidentialite','/accord-traitement','/mentions-legales','/conditions-vente',...guides.map(guide=>'/ressources/'+guide.slug)];
const errors=[];

async function measurePerformance(){
  const measurements=[];
  for(const mobile of [false,true])for(let run=1;run<=3;run++){
    const context=await browser.newContext({viewport:mobile?{width:390,height:820}:{width:1440,height:900},hasTouch:mobile});
    await context.addInitScript(()=>{
      window.marketingVitals={lcp:0,cls:0,interaction:0};
      for(const type of ['largest-contentful-paint','layout-shift','event']){
        const observer=new PerformanceObserver(list=>{
          for(const entry of list.getEntries()){
            if(type==='largest-contentful-paint')window.marketingVitals.lcp=entry.startTime;
            if(type==='layout-shift'&&!entry.hadRecentInput)window.marketingVitals.cls+=entry.value;
            if(type==='event'&&entry.interactionId&&entry.duration>window.marketingVitals.interaction){
              window.marketingVitals.interaction=entry.duration;
              window.marketingVitals.interactionControl=entry.target?.closest('button,a')?.textContent.trim().slice(0,50)??entry.name;
            }
          }
        });
        observer.observe({type,buffered:true,...(type==='event'?{durationThreshold:16}:{})});
      }
    });
    const page=await context.newPage();
    const cdp=await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    if(mobile){
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1152000,uploadThroughput:192000,connectionType:'cellular4g'});
    }
    await page.goto(base+'/',{waitUntil:'networkidle'});
    await page.waitForFunction(()=>window.marketingVitals.lcp>0);
    await page.getByRole('button',{name:'Compris',exact:true}).click().catch(()=>{});
    await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
    if(await page.locator('.tv-header').count()){
      if(mobile){await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('button',{name:'Fermer le menu'}).click();}
      else{await page.getByRole('button',{name:'Produit',exact:true}).click();await page.keyboard.press('Escape');}
      await page.getByRole('button',{name:'Par quoi commencer la reprise ?',exact:true}).click();
      await page.locator('.tv-chat-source').getByText('Première semaine de reprise',{exact:true}).waitFor();
    }else{
      const menu=page.getByRole('button',{name:'Ouvrir le menu',exact:true});
      if(await menu.isVisible()){await menu.click();await page.keyboard.press('Escape');}
    }
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const metrics=await page.evaluate(()=>({...window.marketingVitals,
      domReady:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
      resources:performance.getEntriesByType('resource').length}));
    measurements.push({viewport:mobile?'mobile 4G x4':'desktop',run,...metrics});
    await context.close();
  }
  if(save)await writeFile(resolve(evidence,online?'performance-online.json':'performance-local.json'),JSON.stringify(measurements,null,2));
  console.log(JSON.stringify(measurements));
}

async function visit(page,path){
  const response=await page.goto(base+path,{waitUntil:'commit',timeout:30000});
  assert.ok(response?.ok(),`${path} returned ${response?.status()}`);
  await page.locator('main h1').first().waitFor();
  await page.locator('.tc-status').waitFor({state:'attached'});
  const dismiss=page.getByRole('button',{name:'Compris',exact:true});
  if(await dismiss.isVisible())await dismiss.click();
}

function screenshot(page,key,fullPage=false){return save?page.screenshot({path:resolve(evidence,key+'.png'),fullPage}):undefined;}

async function auditWidth(page,path,width){
  await visit(page,path);
  assert.equal(await page.locator('main h1').count(),1,`${path} main headings at ${width}`);
  const bounds=await page.evaluate(()=>({actual:innerWidth,scroll:document.documentElement.scrollWidth,
    hero:document.querySelector('main h1').getBoundingClientRect().width,
    exceeding:document.documentElement.scrollWidth>innerWidth?[...document.querySelectorAll('body *')]
      .filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>[el.tagName,el.className]):[]}));
  assert.ok(bounds.scroll<=bounds.actual+1,`${path} overflows at ${width}: ${bounds.scroll} ${JSON.stringify(bounds.exceeding)}`);
  assert.ok(bounds.hero>0&&bounds.hero<=width,`${path} heading fits at ${width}`);
  for(const img of await page.locator('main img[fetchpriority=high]').all())assert.ok(await img.evaluate(el=>el.complete&&el.naturalWidth>0));
}

async function interact(page,width){
  const header=page.getByRole('banner').filter({has:page.getByRole('link',{name:'Tacivora, accueil'})});
  if(width>900){
    const artwork=page.locator('.tv-hero-visual');
    await artwork.hover({position:{x:24,y:24}});
    await page.waitForFunction(()=>parseFloat(document.querySelector('.tv-hero-visual').style.getPropertyValue('--hero-x'))<0);
    await screenshot(page,'desktop-hover-artwork');
    const product=header.getByRole('button',{name:'Produit',exact:true});
    await product.focus();await page.keyboard.press('Enter');
    await header.getByRole('link',{name:/Chat du cabinet/}).waitFor();
    await screenshot(page,'desktop-menu');
    await page.keyboard.press('Escape');
    assert.equal(await product.getAttribute('aria-expanded'),'false');
    assert.equal(await product.evaluate(button=>document.activeElement===button),true);
  }else{
    assert.equal(await header.evaluate(element=>getComputedStyle(element).backdropFilter),'none');
    const note=await page.locator('.tv-hero-note').boundingBox();
    const guide=await page.getByRole('button',{name:'Ouvrir le guide Tacivora'}).boundingBox();
    assert.ok(note&&guide&&note.x+note.width<guide.x,'The example card and help button have separate space.');
    await header.getByRole('button',{name:'Menu',exact:true}).click();
    const menu=page.getByRole('dialog',{name:'Menu',exact:true});
    await menu.getByRole('link',{name:'Connexion'}).waitFor();
    await screenshot(page,'mobile-menu');
    await menu.getByRole('button',{name:'Fermer le menu'}).click();
    await menu.waitFor({state:'hidden'});
  }
  const workflow=page.locator('.tv-workflow-story');
  const choices=page.getByRole('group',{name:'Étapes de la passation'});
  await workflow.scrollIntoViewIfNeeded();
  if(width>960){
    await page.locator('.tv-workflow-story[data-scroll-ready]').waitFor();
    let previousOffset;
    let registration;
    for(const progress of [0,.16,.42,.68,.96,.30,0]){
      const y=await workflow.evaluate(el=>{const rect=el.getBoundingClientRect();return {top:rect.top+scrollY-80,distance:rect.height-innerHeight+80};});
      await page.evaluate(value=>scrollTo({top:value,behavior:'instant'}),y.top+y.distance*progress);
      await page.waitForFunction(goal=>{
        const visual=document.querySelector('.tv-blueprint');
        return visual.dataset.step===String(Math.round(goal*2))&&Math.abs(parseFloat(getComputedStyle(visual).getPropertyValue('--story-progress'))-goal)<.06;
      },progress);
      const details=await page.locator('.tv-blueprint').evaluate(el=>({offset:getComputedStyle(el.querySelector('.tv-blueprint-signal')).strokeDashoffset,position:getComputedStyle(el.closest('.tv-workflow-pin')).position,status:el.dataset.step}));
      assert.equal(details.position,'sticky');
      assert.equal(details.status,String(Math.round(progress*2)));
      if(progress===.16)registration=details.offset;
      if(progress===.68)assert.notEqual(details.offset,registration);
      if(progress===0&&previousOffset!==undefined)await screenshot(page,'scroll-reverse');
      else await screenshot(page,'scroll-'+Math.round(progress*100));
      previousOffset=details.offset;
    }
  }else{
    await choices.getByRole('button',{name:/Faire relire/}).click();
    assert.equal(await choices.getByRole('button',{name:/Faire relire/}).getAttribute('aria-pressed'),'true');
    assert.equal(await workflow.getAttribute('data-scroll-ready'),null);
  }
  const prompt=page.getByRole('button',{name:'Par quoi commencer la reprise ?',exact:true});
  await prompt.click();
  await page.locator('.tv-chat-source').getByText('Première semaine de reprise',{exact:true}).waitFor();
  assert.equal(await prompt.getAttribute('aria-pressed'),'true');
  await screenshot(page,width>900?'desktop-chat':'mobile-chat');
}

async function commercialChecks(page){
  await visit(page,'/tarifs');
  assert.deepEqual(await page.locator('.pricing-amount strong').allTextContents(),['149 €','299 €']);
  assert.equal(await page.getByRole('link',{name:'Choisir Essentiel',exact:true}).getAttribute('href'),'/espace?billing=offers&offre=essentiel');
  assert.equal(await page.getByRole('link',{name:'Choisir Équipe',exact:true}).getAttribute('href'),'/espace?billing=offers&offre=equipe');
  await visit(page,'/decouvrir?cas=absence');
  const main=page.getByRole('main');
  assert.match(await main.innerText(),/Une absence|Remplacement|s’absente/i);
  const continueButton=main.getByRole('button',{name:/continuer|commencer|suivant/i}).last();
  if(await continueButton.count())await continueButton.click();
  await visit(page,'/demo/');
  await page.locator('.tc-workbench').waitFor();
  assert.equal(await page.locator('.tv-site').count(),0);
  if(online){
    for(const route of ['/connexion/','/inscription/']){
      await page.goto(base+route,{waitUntil:'domcontentloaded'});
      await page.locator('.ta-auth').waitFor({timeout:20000});
      await page.getByText(/Google/, {exact:false}).filter({visible:true}).first().waitFor({timeout:20000});
    }
    await page.goto(base+'/espace?billing=offers&offre=essentiel',{waitUntil:'domcontentloaded'});
    await page.waitForURL(/inscription.*offre-essentiel/, {timeout:20000});
    await page.locator('.ta-auth-offer').getByText('Essentiel',{exact:true}).waitFor();
  }
}

try{
  if(process.env.TACIVORA_PERFORMANCE==='1')await measurePerformance();
  else{
  let checked=0;
  for(const width of widths){
    const context=await browser.newContext({viewport:{width,height:width<600?820:900},hasTouch:width<900,
      ...(save&&width===1440?{recordVideo:{dir:evidence,size:{width:960,height:600}}}:{})});
    const page=await context.newPage();
    page.setDefaultTimeout(22000);
    page.on('pageerror',error=>errors.push({url:page.url(),message:error.message}));
    for(const path of (width===1440||width===768||width===360?routes:['/','/tarifs','/securite','/ressources','/decouvrir'])){
      await auditWidth(page,path,width);checked++;
      if(width===1440||width===360)await screenshot(page,'page-'+width+'-'+(path.slice(1).replaceAll('/','-')||'accueil'));
    }
    if(width===1440||width===390){await visit(page,'/');await interact(page,width);}
    if(width===1440)await commercialChecks(page);
    await context.close();
  }
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}});
  await visit(page,'/');
  await page.locator('.tv-workflow-story').scrollIntoViewIfNeeded();
  await page.getByRole('button',{name:/Reprendre/}).click();
  assert.equal(await page.locator('.tv-workflow-story').getAttribute('data-scroll-ready'),null);
  assert.equal(await page.locator('.tv-blueprint').getAttribute('data-step'),'2');
  await page.close();
  assert.deepEqual(errors,[],'Unhandled browser errors');
  const result={engine:safari?'WebKit':'Chromium',publicRoutes:routes.length,widths,checks:checked,menu:true,chatSimulation:true,scrollAndReverse:true,reducedMotion:true,commercialLinks:true,authEntryOnline:Boolean(online),pageErrors:errors.length};
  if(save)await writeFile(resolve(evidence,online?'production.json':'local.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
  }
}finally{await browser.close();server.close();}
