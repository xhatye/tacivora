import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const root=process.env.TACIVORA_TEST_ROOT||'https://www.tacivora.com',folder=process.env.TACIVORA_QA_DIR||'artifacts/chat-usage-live-qa';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await context.addInitScript(()=>{sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme','dark');localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done')});
 const page=await context.newPage();page.setDefaultTimeout(30000);
 await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});await page.locator('.home-search').waitFor();await page.getByRole('button',{name:'Chat',exact:true}).click();
 const trigger=page.getByRole('button',{name:'Utilisation de l’IA',exact:true}),panel=page.getByRole('dialog',{name:'Utilisation de l’IA',exact:true});
 await trigger.click();await panel.getByRole('progressbar').first().waitFor();
 const read=()=>panel.locator('.chat-usage-window').evaluateAll(nodes=>nodes.map(node=>{const numbers=node.querySelector('small').textContent.match(/\d+/g).map(Number);return {used:numbers[0],limit:numbers[1],remaining:node.querySelector('progress').value}}));
 const before=await read();assert.equal(before.length,2);await page.keyboard.press('Escape');
 const composer=page.locator('.dossier-assistant .search-composer');await composer.locator('textarea').fill('À quoi sert Tacivora ?');await composer.getByRole('button',{name:'Envoyer la question',exact:true}).click();
 await page.locator('.chat-reply .answer-text').first().waitFor();await trigger.click();
 await page.waitForFunction(expected=>{const text=document.querySelector('.chat-usage-window small')?.textContent;return text&&Number(text.match(/\d+/)?.[0])===expected},before[0].used+1);
 const after=await read();assert.equal(after[0].used,before[0].used+1);assert.equal(after[1].used,before[1].used+1);
 await page.screenshot({path:folder+'/real-usage-dark.png',fullPage:true});
 await writeFile(folder+'/real-usage.json',JSON.stringify({root,before,after,checkedAt:new Date().toISOString()},null,2));
 console.log('Real AI response consumed exactly one daily and one weekly unit; live meter updated.');
}finally{await browser.close()}
