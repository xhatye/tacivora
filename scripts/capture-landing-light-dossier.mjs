import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
await mkdir('public/product',{recursive:true});
const b=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
try{
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
 await c.addInitScript(()=>{localStorage.setItem('tacivora:workspace-theme','light');sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}))});
 const p=await c.newPage();await p.goto('https://www.tacivora.com/demo');await p.locator('.tc-workbench').waitFor();
 const tour=p.locator('.gt-layer[open]');if(await tour.waitFor({timeout:4000}).then(()=>true,()=>false))await tour.getByRole('button',{name:'Passer la visite',exact:true}).click();
 const consent=p.getByRole('button',{name:'Compris',exact:true});if(await consent.isVisible())await consent.click();
 await p.getByRole('button',{name:'Ouvrir la navigation',exact:true}).click();
 await p.locator('.sidebar').getByRole('button',{name:/^Dossiers clients(?:\s|$)/}).click();
 await p.getByRole('button',{name:/Atelier Lumière/}).first().click();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
 await p.screenshot({path:'public/product/atelier-lumiere-mobile-light.png',animations:'disabled'});
 console.log('Captured existing demo dossier in light theme.');
}finally{await b.close()}
