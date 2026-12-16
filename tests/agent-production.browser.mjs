import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const root=resolve('artifacts/agent-home-release'),qa=join(root,'production-qa');await mkdir(qa,{recursive:true});
const release=JSON.parse(await readFile(join(root,'release.json'),'utf8')),origin='https://www.tacivora.com';
const files=[['/','index.html'],['/espace','_workspace.html'],...['appEntry','account','runtime','onboarding','appCss','obCss'].map(key=>['/assets/'+release[key],'assets/'+release[key]])];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hashes=[];
for(const[url,path]of files){const response=await fetch(origin+url);assert.equal(response.status,200,url);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(sha(bytes),sha(await readFile(join(root,'site',path))),url+' must match the candidate');hashes.push({url,sha256:sha(bytes)})}
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{for(const width of[1440,390])for(const theme of['light','dark']){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(theme=>{localStorage.setItem('tacivora:workspace-theme',theme);localStorage.setItem('tacivora:workspace-home','dashboard');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));sessionStorage.setItem('tacivora:demo-persona:v1','user-lea')},theme);
 await page.goto(origin+'/demo',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:/Sur quoi travaillons-nous,/}).waitFor();
 assert.equal(await page.locator('.tc-workbench').getAttribute('data-theme'),theme);assert(await page.locator('.agent-home textarea').isVisible());assert.equal(await page.locator('.topbar:visible,.ac-workspace-notice:visible').count(),0);assert.equal(await page.locator('.agent-home .overview-connector-logos img:visible').count(),3);assert(await page.getByRole('button',{name:'Dicter une question',exact:true}).isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:join(qa,`accueil-${width}-${theme}.png`),fullPage:true});
 if(theme==='light')for(const path of['/','/tarifs','/securite']){await page.goto(origin+path,{waitUntil:'domcontentloaded'});const header=page.locator('.pv-nav-actions').first();await header.getByRole('link',{name:'Essayer gratuitement',exact:true}).waitFor();assert.equal(await header.getByRole('link',{name:'Essayer gratuitement',exact:true}).getAttribute('href'),'/inscription');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 assert.deepEqual(errors,[]);results.push({width,theme,agentHome:true,mic:true,publicEntry:true,errors});await context.close();
}await writeFile(join(qa,'checks.json'),JSON.stringify({key:release.key,hashes,results},null,2));console.log(JSON.stringify({key:release.key,assetsMatched:hashes.length,results}))}finally{await browser.close()}
