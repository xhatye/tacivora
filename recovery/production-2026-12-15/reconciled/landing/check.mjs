import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const executablePath=process.env.CHROMIUM || undefined;
const ref=process.env.REFERENCE_DIR;
if(!ref)throw Error('Set REFERENCE_DIR to an offline copy of deployment 6e22ea24.');
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-dev-shm-usage','--disable-background-networking']});
const hash=data=>createHash('sha256').update(data).digest('hex');
const compare=(a,b)=>{
 const check=hash(a)===hash(b);
 if(check)return {exact:true,sha256:hash(a)};
 let stats=spawnSync('python3',['-c',[
   'from PIL import Image,ImageChops',
   'from io import BytesIO',
   'import sys',
   'd=sys.stdin.buffer.read()',
   'a,b=[Image.open(BytesIO(img)).convert("RGB") for img in (d[:'+a.length+'],d['+a.length+':])]',
   'diff=ImageChops.difference(a,b)',
   'print(diff.getbbox(),sum(1 for p in diff.getdata() if p!=(0,0,0)))',
 ].join('\n')],{input:Buffer.concat([a,b]),encoding:'utf8'});
 return {exact:false,diff:stats.stdout};
};
async function capture(root,width,height){
 const page=await browser.newPage({viewport:{width,height},locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'block'});
 const failures=[],blocked=[],requests=new Set();
 page.on('pageerror',err=>failures.push(err.message));
 page.setDefaultTimeout(4500);
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());let f=path.resolve(root,'.'+u.pathname);
  if(u.origin!=='https://local.test'||f!==root&&!f.startsWith(root+'/')||r.request().method()!=='GET'){
   blocked.push(u.hostname);return r.abort();
  }
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f+='/index.html';
  if(!fs.existsSync(f)){failures.push('missing: '+u.pathname);return r.abort()}
  requests.add(u.pathname);
  await r.fulfill({path:f});
 });
 await page.goto('https://local.test/');
 await page.waitForSelector('.pv-home.lc-refined');
 await page.waitForSelector('.pv-hero-devices img[src$="ecran-tva.webp"]');
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.pv-hero img')].map(img=>img.decode()));});
 await page.waitForTimeout(500);
 const snap=()=>page.screenshot({animations:'disabled'});
 const result={cookies:await snap()};
 await page.getByRole('button',{name:'Compris',exact:true}).click();
 await page.waitForTimeout(250);
 result.normal=await snap();
 const metadata=await page.evaluate(()=>{
  const rect=e=>{let {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height]};
  return {
    text:document.body.innerText.trim(),
    sections:[...document.querySelector('main').children].map(el=>[el.className,el.offsetHeight]),
    links:[...document.querySelectorAll('a')].map(a=>[a.textContent.trim(),a.getAttribute('href')]),
    overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,
    layout:Object.fromEntries(['.pv-header','.pv-nav','.pv-brand','.pv-hero','.pv-hero-layout','.pv-hero-copy','.pv-hero h1','.pv-hero p','.pv-hero-devices','.pv-hero-surface','.pv-hero-phone','.tg-launcher','.pv-flow'].map(s=>[s,rect(document.querySelector(s))]))
  }
 });
 await page.getByRole('button',{name:'Ouvrir le menu',exact:true}).click();
 await page.waitForTimeout(150);
 result.menu=await snap();
 await page.keyboard.press('Escape');
 metadata.focusReturn=await page.locator('.pv-menu-trigger[aria-label="Ouvrir le menu"]').evaluate(el=>el===document.activeElement);
 await page.evaluate(()=>window.scrollTo({top:300,behavior:'instant'}));await page.waitForTimeout(200);
 result.fold=await snap();
 await page.evaluate(()=>document.getElementById('fonctionnement').scrollIntoView());
 await page.waitForTimeout(450);
 result.flow=await snap();
 await page.close();
 return {result,metadata,failures,blocked,requests:[...requests]};
}
try{
 for(const [w,h] of [[1440,900],[390,844]]){
  const [a,b]=await Promise.all([capture(ref,w,h),capture(path.resolve('dist'),w,h)]);
  console.log(w,'page errors',a.failures,b.failures,'blocked requests',a.blocked.length,b.blocked.length);
  for(const name in a.result) console.log(w,name,compare(a.result[name],b.result[name]));
  for(const k in a.metadata){
   const x=a.metadata[k],y=b.metadata[k];
   if(JSON.stringify(x)===JSON.stringify(y)){console.log(w,k,'equal');continue}
   if(k==='text'){const before=x.split('\n'),after=y.split('\n');console.log('missing text',before.filter(t=>!after.includes(t)),'extra text',after.filter(t=>!before.includes(t)));continue}
   if(Array.isArray(x)){console.log(w,k,'missing',x.filter(t=>!y.some(u=>JSON.stringify(u)===JSON.stringify(t))),'extra',y.filter(t=>!x.some(u=>JSON.stringify(u)===JSON.stringify(t))));continue}
   console.log(w,k,x,y);
  }
 }
} finally {await browser.close()}
