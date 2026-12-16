import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/blue-landing-release/site'), out='artifacts/reference-landing-capture';
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{let p=new URL(req.url,'http://localhost').pathname;if(p==='/')p='/index.html';const file=resolve(root,'.'+p);try{const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
try{const p=await browser.newPage({viewport:{width:1440,height:1000}});await p.goto('http://127.0.0.1:'+server.address().port);await p.locator('.lm-section').waitFor();
console.log(await p.locator('.pv-home').evaluate(e=>({children:[...e.children].map(c=>({tag:c.tagName,cls:c.className,id:c.id,text:c.innerText?.slice(0,200)})),header:e.querySelector('.pv-header').outerHTML,hero:e.querySelector('.pv-hero').innerHTML.slice(0,9000),offer:e.querySelector('.pv-offer-copy').innerText,final:e.querySelector('.pv-final').innerText})));
await p.screenshot({path:out+'/before.png'});
await p.goto('https://headroom.com');await p.waitForTimeout(1400);await p.screenshot({path:out+'/headroom-top.png'});
const survey=await p.evaluate(()=>({title:document.title,sections:[...document.querySelectorAll('h1,h2')].map(e=>e.innerText),fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),animations:document.getAnimations().slice(0,8).map(a=>({type:a.constructor.name,timing:a.effect?.getTiming()}))}));await writeFile(out+'/headroom.json',JSON.stringify(survey,null,2));console.log(survey);
}finally{await browser.close();server.close()}
