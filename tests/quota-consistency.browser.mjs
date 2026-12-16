import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {chromium} from 'playwright';
const live=process.env.TACIVORA_LIVE==='1';
const root=resolve('artifacts/software-rollback-release/site'),qa=resolve('artifacts/software-rollback-release/quota-qa');await mkdir(qa,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root))throw Error();if((await stat(p)).isDirectory())p=join(p,'index.html');res.setHeader('content-type',mime[extname(p)]||'application/octet-stream');res.end(await readFile(p))}catch{res.statusCode=404;res.end('Not found')}});await new Promise(r=>server.listen(4224,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];

try{for(const width of[1440,390])for(const theme of['light','dark']){
 const context=await browser.newContext({viewport:{width,height:1000},timezoneId:'Europe/Paris',reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(theme=>{localStorage.setItem('tacivora:workspace-theme',theme);sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done')},theme);
 let used=9,reads=0;const resetAt='2026-12-07T08:11:07.848Z';
 await page.route('**/*public/ai-usage*',route=>{reads++;return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({scope:'dossier',blockedBy:used===10?[{kind:'dossier',message:'La limite quotidienne de réponses IA dans la démo est atteinte.',resetAt}]:[],windows:[{kind:'daily',limit:10,used,remaining:10-used,saturated:used===10,resetAt},{kind:'weekly',limit:50,used:14,remaining:36,saturated:false,resetAt:'2026-12-07T00:00:00Z'}],totals:[{kind:'daily',limit:30,used:12,remaining:18}]})})});
 await page.route('**/*demo-ontology-chat*',route=>{used=10;return route.fulfill({status:429,contentType:'application/json',body:JSON.stringify({error:'La limite quotidienne de réponses IA dans la démo est atteinte.',retryAt:resetAt})})});
 await page.goto(live?'https://www.tacivora.com/demo/':'http://127.0.0.1:4224/demo/',{waitUntil:'domcontentloaded'});
 if(width===390)await page.getByRole('button',{name:'Ouvrir la navigation',exact:true}).click();await page.getByRole('button',{name:'Chat',exact:true}).first().click();
 const trigger=page.locator('.dossier-assistant .chat-usage-trigger').first(),panel=page.getByRole('dialog',{name:'Utilisation de l’IA',exact:true});
 await trigger.click();await panel.getByText('9 / 10 demandes utilisées',{exact:true}).waitFor();await page.keyboard.press('Escape');
 const input=page.locator('.assistant-chat textarea').last();await input.fill('Bonjour');await input.press('Enter');
 await page.getByText(/Réessayez à partir du 7 décembre 2026 à 09:11/).waitFor();
 await trigger.click();await panel.getByText('10 / 10 demandes utilisées',{exact:true}).waitFor();assert(await panel.getByText('0 % restants',{exact:true}).isVisible());assert(await panel.getByText('72 % restants',{exact:true}).isVisible());
 assert.match(await panel.innerText(),/09:11/);assert.match(await panel.innerText(),/Démo · chat/);assert(!/30 demandes|60 %/.test(await panel.innerText()));assert(reads>=2);
 const box=await panel.boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=width);assert.deepEqual(errors,[]);
 await page.screenshot({path:join(qa,(live?'live-':'')+'quota-'+width+'-'+theme+'.png'),fullPage:true});results.push({width,theme,scope:'dossier',daily:'10/10',weekly:'14/50',reset:'09:11 Europe/Paris',refreshAfter429:true,errors});await context.close();
}await writeFile(join(qa,live?'live-checks.json':'checks.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results))}finally{await browser.close();server.closeAllConnections();server.close()}
