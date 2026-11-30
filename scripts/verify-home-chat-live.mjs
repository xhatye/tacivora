import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
const root=process.env.TACIVORA_TEST_ROOT||'https://www.tacivora.com',folder='artifacts/home-chat-reference-qa',checks=[];
try{
 for(const [width,theme]of [[1440,'dark'],[390,'light']]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
  await page.addInitScript(theme=>{
   sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme',theme);
   localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
   localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
  },theme);
  await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});
  const home=page.locator('.home-chat-overview');await home.waitFor();
  await home.getByRole('button',{name:'Démarrer la dictée',exact:true}).waitFor();
  assert.equal(await home.locator('.home-search-shortcuts>button').count(),10);
  assert.equal(await home.locator('.overview-connector-logos img').count(),3);
  assert.equal(await home.getByRole('button',{name:'Envoyer la question',exact:true}).count(),0);
  const layout=await home.evaluate(node=>{
   const box=selector=>{const r=node.querySelector(selector).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};
   return {container:box('.home-search-inner'),composer:box('.home-search-composer'),sources:box('.search-sources-trigger'),options:box('[aria-label="Options de recherche"]'),voice:box('[aria-label="Dicter une question"]'),
    rows:new Set([...node.querySelectorAll('.home-search-shortcuts>button')].map(button=>Math.round(button.getBoundingClientRect().top))).size};
  });
  assert.equal(layout.container.width,layout.composer.width);assert(layout.sources.right<layout.options.x);assert(layout.options.right<=layout.voice.x);
  if(width===1440){assert.equal(layout.rows,2);assert(layout.composer.height<=105)}
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await home.screenshot({path:folder+'/live-home-chat-'+width+'-'+theme+'.png'});
  checks.push({width,theme,layout});await context.close();
 }
 await writeFile(folder+'/live-home-chat.json',JSON.stringify({root,checkedAt:new Date().toISOString(),checks},null,2));
 console.log('Live home chat verified on desktop and mobile.');
}finally{await browser.close()}
