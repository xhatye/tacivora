import {chromium} from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [qa,baseline,pin]=process.argv.slice(2);
const manifest=JSON.parse(fs.readFileSync(pin,'utf8'));
const wrapper=resolve(qa,'preview-diff/workspace-only.html');
assert.equal(createHash('sha256').update(fs.readFileSync(wrapper)).digest('hex'),manifest.previewShellSHA256);
const files=new Map(manifest.newAssetsOnly.map(f=>['/'+f.path,f.sha256]));
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--host-resolver-rules=MAP * ~NOTFOUND']});
try{
for(const width of [1440,390,320]){
const p=await b.newPage({viewport:{width,height:width===320?640:900},reducedMotion:width===390?'reduce':'no-preference',hasTouch:width<600,colorScheme:width===390?'light':'dark'});
p.setDefaultTimeout(8000);
const errors=[],posts=[];
p.on('pageerror',err=>errors.push(err.message));
p.on('request',req=>{if(req.method()==='POST')posts.push(req.url())});
await p.route('**/*',r=>{
 const u=new URL(r.request().url()),path=u.pathname;
 if(u.origin!=='https://www.tacivora.com'||r.request().method()!=='GET'||path.includes('..'))return r.abort();
 const file=path==='/demo/'?wrapper:resolve(files.has(path)?resolve(qa,'assets-only'):baseline,'.'+path);
 if(files.has(path))assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),files.get(path));
 return fs.existsSync(file)?r.fulfill({path:file}):r.abort();
});
await p.addInitScript(()=>{
 sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');
 localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
 localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
});
await p.goto('https://www.tacivora.com/demo/');await p.locator('.app-shell').waitFor();
for(const mode of ['home','side','full']){
 if(mode==='side'&&width<600)continue;
 if(mode==='side')await p.getByRole('button',{name:'Ouvrir le chat latéral'}).click();
 if(mode==='full'){
   if(width===1440)await p.reload();
   await p.locator('.app-shell').waitFor();
   const nav=p.getByRole('button',{name:'Ouvrir la navigation',exact:true});if(await nav.isVisible())await nav.click();
   await p.locator('#workspace-sidebar').getByRole('button',{name:'Chat',exact:true}).click();
 }
 const trigger=p.locator(mode==='side'?'#workspace-chat-dock .rollback-model-trigger:visible':'.rollback-model-trigger:visible').last();
 assert.equal((await trigger.innerText()).trim(),'Démo');
 await trigger.click();
 const menu=p.locator('.rollback-model-menu:visible');
 const more=menu.getByText('Plus de modèles',{exact:true});
 await more.click();
 const vendor=menu.locator('[data-vendor=OpenAI]');
 if(width>600)await vendor.hover();else await vendor.tap();
 const choice=menu.getByText('GPT-OSS 120B',{exact:true});
 await choice.waitFor();await choice.scrollIntoViewIfNeeded();
 const box=await choice.boundingBox();
 assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=p.viewportSize().height);
 assert.equal(await choice.getAttribute('aria-disabled'),'true');
 assert.match(await menu.locator('.tier-choice[aria-checked=true]').innerText(),/Gemma 4/);
 assert.equal(await menu.getByText('Utilisation').count(),0);
 assert.equal(await menu.locator('[data-vendor]').count(),5);
 assert.equal(await menu.getByText(/Paramètres|Basique/).count(),0);
 assert.equal(await menu.locator('[data-vendor] img').evaluateAll(imgs=>imgs.filter(i=>i.naturalWidth).length),5);
 assert.equal(await menu.locator('.tier-choice').nth(1).getAttribute('aria-disabled'),'true');
 await choice.focus();await p.keyboard.press('Enter');
 await p.keyboard.press('Escape');
 await vendor.waitFor();
 await p.keyboard.press('ArrowRight');
 await choice.waitFor();
 await p.keyboard.press('ArrowLeft');
 await choice.waitFor({state:'hidden'});
 await p.keyboard.press('Escape');
 await menu.waitFor({state:'hidden'});
 assert.deepEqual(posts,[]);
 assert.deepEqual(errors,[]);
 console.log('PASS model menu',mode,width);
 }
 const sidebar=p.getByRole('button',{name:'Ouvrir la navigation',exact:true});if(await sidebar.isVisible())await sidebar.click();
 await p.getByRole('button',{name:'Paramètres du cabinet',exact:true}).first().click();
 const settings=p.locator('.tc-settings');
 await settings.waitFor();
 assert.equal(await settings.locator('img').count(),5);
 assert.equal(await settings.getByRole('switch').count(),6);
 assert.equal(await settings.locator('button[role=switch]:enabled').count(),0);
 assert.match(await settings.innerText(),/Gemma 4 · Modèle démo/);
 assert.equal(await settings.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
 await settings.screenshot({path:resolve(qa,'settings-'+width+'.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS model settings',width);
 await p.close();
}
}finally{await b.close()}
