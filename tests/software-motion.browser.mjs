import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/software-rollback-release/site'),qa=resolve('artifacts/software-rollback-release/motion-qa');await mkdir(qa,{recursive:true});
const live=process.env.TACIVORA_LIVE==='1',mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=live?null:createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root))throw Error();if((await stat(p)).isDirectory())p=join(p,'index.html');res.setHeader('content-type',mime[extname(p)]||'application/octet-stream');res.end(await readFile(p))}catch{res.statusCode=404;res.end('Not found')}});if(server)await new Promise(r=>server.listen(4218,'127.0.0.1',r));const origin=live?'https://www.tacivora.com':'http://127.0.0.1:4218';
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{for(const [width,theme,reduced]of [[1440,'light',false],[1440,'dark',false],[390,'dark',false],[390,'light',true]]){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:reduced?'reduce':'no-preference'}),page=await context.newPage(),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(theme=>{localStorage.setItem('tacivora:workspace-theme',theme);sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');for(const v of['dashboard','clients','knowledge','review','matrix','settings'])localStorage.setItem('tacivora:section-welcome:v2:'+JSON.stringify(['demo-conseil','user-lea','admin'])+':'+v,'done')},theme);
 await page.goto(origin+'/demo/',{waitUntil:'domcontentloaded'});await page.locator('.rollback-neutral').waitFor();assert(await page.locator('body').getAttribute('data-software-motion')!==null);
 const coverage=await page.locator('.rollback-neutral').evaluate(root=>[...root.querySelectorAll('button,a[href],summary,[role=tab],input,select,textarea')].filter(el=>el.getBoundingClientRect().width>0&&!el.disabled).map(el=>({tag:el.tagName,label:el.getAttribute('aria-label')||el.textContent?.trim().slice(0,40),durations:getComputedStyle(el).transitionDuration.split(',').map(s=>parseFloat(s)*1000)})));
 assert(coverage.length>20);assert(coverage.every(row=>row.durations.every(ms=>reduced?ms<=.02:ms>=70&&ms<=240)),JSON.stringify(coverage));
 const model=page.getByRole('button',{name:'Modèle de l’IA',exact:true}).first(),menu=page.getByRole('menu',{name:'Modèle de l’IA',exact:true});
 await model.click();await menu.waitFor();
 const opening=await menu.evaluate(el=>({opacity:getComputedStyle(el).opacity,transition:getComputedStyle(el).transitionProperty,animations:el.getAnimations().map(a=>({duration:a.effect.getTiming().duration,frames:a.effect.getKeyframes().map(f=>({opacity:f.opacity,translate:f.translate,scale:f.scale}))}))}));
 if(!reduced){assert(opening.transition.includes('overlay'));assert(opening.transition.includes('display'));assert(opening.animations.some(a=>a.duration===150),'Opening must have a real 150ms animation');}
 await menu.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
 const beforeClose=await menu.boundingBox();await page.keyboard.press('Escape');
 const closing=await page.locator('.rollback-model-menu').evaluate(el=>({open:el.matches(':popover-open'),height:el.getBoundingClientRect().height,animations:el.getAnimations().map(a=>a.effect.getTiming().duration)}));
 assert.equal(closing.open,false);if(!reduced){assert(closing.animations.includes(150),'Closing must animate instead of disappearing');assert(Math.abs(closing.height-beforeClose.height)<3,'Closing must preserve popup contents and height')}
 await menu.waitFor({state:'hidden'});assert.equal(await model.getAttribute('aria-expanded'),'false');
 await model.click();await menu.waitFor();await page.getByRole('heading',{name:/Bonjour/}).click();await menu.waitFor({state:'hidden'});
 if(width===1440){await page.getByRole('button',{name:'Rechercher dans votre cabinet',exact:true}).click();const dialog=page.locator('dialog[open]').first();await dialog.waitFor();if(!reduced)assert(await dialog.evaluate(el=>el.getAnimations().some(a=>a.effect.getTiming().duration===150)));await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})}
 await page.getByRole('tab',{name:'Consignes',exact:true}).click();assert.equal(await page.getByRole('tab',{name:'Consignes',exact:true}).getAttribute('aria-selected'),'true');
 if(width<900)await page.getByRole('button',{name:'Ouvrir la navigation',exact:true}).click();await page.locator('.sidebar').getByRole('button',{name:'Dossiers clients',exact:true}).click();await page.locator('.tc-workbench[data-view=clients]').waitFor();
 const dossierControls=await page.locator('#main-content').evaluate(root=>[...root.querySelectorAll('button,a[href],input,select,[role=button],[tabindex="0"]')].filter(el=>el.getBoundingClientRect().width>0&&!el.disabled).map(el=>getComputedStyle(el).transitionDuration.split(',').map(s=>parseFloat(s)*1000)));
 assert(dossierControls.length>5);assert(dossierControls.every(durations=>durations.every(ms=>reduced?ms<=.02:ms>=70&&ms<=240)));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});assert.equal(await page.locator('body').getAttribute('data-software-motion'),null);assert.equal(await page.locator('link[href*="rollback-neutral"]').count(),0);
 results.push({width,theme,reduced,clickableControls:coverage.length,dossierControls:dossierControls.length,allControlsCovered:true,opening,closing,keyboardAndDismissal:true,landingExcluded:true,errors});await context.close();
}await writeFile(join(qa,live?'live.json':'checks.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(({opening,closing,...r})=>r)))}finally{await browser.close();if(server){server.closeAllConnections();server.close()}}
