import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/software-rollback-release/site'),qa=resolve('artifacts/software-rollback-release/auth-qa');await mkdir(qa,{recursive:true});
const live=process.env.TACIVORA_LIVE==='1',mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'}),results=[];
try{for(const width of [1440,390])for(const path of ['/connexion','/inscription']){
 const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 if(!live)await page.route('https://www.tacivora.com/**',async route=>{const url=new URL(route.request().url());let file=resolve(root,'.'+url.pathname);try{const info=await stat(file).catch(()=>null);if(info?.isDirectory())file=join(file,'index.html');else if(!info)file+='.html';const bytes=await readFile(file);await route.fulfill({body:bytes,contentType:mime[extname(file)]||'application/octet-stream'})}catch{await route.continue()}});
 await page.goto('https://www.tacivora.com'+path,{waitUntil:'domcontentloaded'});await page.locator('.cl-formFieldInput').first().waitFor({timeout:45000});
 assert(await page.locator('.cl-formButtonPrimary').first().isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
 await page.screenshot({path:join(qa,`${live?'live-':''}${path.slice(1)}-${width}.png`),fullPage:true});results.push({width,path,clerkForm:true,overflow:false,errors});await context.close();
}await writeFile(join(qa,live?'live.json':'checks.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results))}finally{await browser.close()}
