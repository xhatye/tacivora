import {createRequire} from 'node:module'
const {chromium}=createRequire(resolve(process.env.TOOL_ROOT||'.','package.json'))('playwright')
import fs from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true})
const origin='https://www.tacivora.com',dir=process.env.PAGES_TREE
assert.ok(dir,'Expected a complete local Pages tree')
async function open(route='/demo/',width=1400,height=1000,deviceScaleFactor=1,theme='light',motion='reduce'){
 const p=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:motion,deviceScaleFactor,serviceWorkers:'block',locale:'fr-FR',timezoneId:'Europe/Paris',isMobile:width<500,hasTouch:width<500})
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>console.log('error',e.message.slice(0,120)))
 await p.route('**/*',r=>{const u=new URL(r.request().url()),path=u.pathname
 if(u.origin!==origin||r.request().method()!=='GET'||path.includes('..'))return r.abort()
 const file=resolve(dir,'.'+(path==='/demo/'?'/_demo-vat-dec16.html':path==='/faq'?'/faq.html':path==='/'?'/index.html':path))
 return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()})
 await p.goto(origin+route,{waitUntil:'domcontentloaded'})
 await p.locator(route==='/faq'?'.public-faq':route==='/'?'.pv-home':'.app-shell').waitFor({timeout:15000})
 await p.waitForTimeout(760)
 for(const name of ['Compris']){const el=btn(p,name);if(await el.isVisible())await el.click()}
 await p.evaluate(()=>document.fonts.ready)
 return p
}
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
try{
for(const width of [1440,390]){
 const p=await open('/',width,900,1,width===390?'dark':'light','no-preference')
 const check=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await check()
 const menu=p.locator('.pv-menu-trigger').first()
 await menu.click()
 const faq=p.locator('.pv-drawer-main a[href="/faq"]')
 await faq.waitFor()
 if(width===1440){
  await faq.hover();await p.waitForTimeout(300)
  assert.notEqual(await faq.evaluate(e=>getComputedStyle(e).transform),'none')
 }
 await p.keyboard.press('Escape')
 await faq.waitFor({state:'hidden'})
 await p.locator('.hi-card-2 .hi-capture').waitFor()
 const scene=p.locator('.lt-tour')
 await scene.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await p.waitForTimeout(360)
 assert.match(await scene.locator('.lt-ai-video video').evaluate(e=>getComputedStyle(e).filter),/saturate/)
 const choices=p.locator('.source-picker button')
 for(let i=0;i<6;i++){await choices.nth(i).click();assert.equal(await choices.nth(i).getAttribute('aria-pressed'),'true');await check()}
 const gallery=p.locator('.pv-offer-gallery')
 await gallery.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
 await p.waitForTimeout(540)
 for(let i=0;i<7;i++){
  await gallery.locator('.pv-gallery-segments button').nth(i).click()
  await p.waitForTimeout(140)
  const img=gallery.locator('.pv-gallery-slide[aria-hidden=false] img')
  await img.evaluate(el=>el.decode())
  assert.equal(await img.evaluate(el=>el.naturalWidth),2100)
 }
 await p.waitForFunction(()=>document.querySelector('.pv-offer-gallery video')?.currentTime>0)
 await check();await p.close()
 const q=await open('/faq',width,900,1,'light','no-preference')
 const links=q.locator('.public-faq-nav a')
 for(let i of [1,3,2,0]){
  await links.nth(i).click();await q.waitForFunction(i=>document.querySelectorAll('.public-faq-nav a')[i].ariaCurrent==='location',i);await q.waitForTimeout(200)
  assert.equal(await links.nth(i).getAttribute('aria-current'),'location','FAQ '+i)
 }
 await q.locator('.public-faq-topic details summary').first().click()
 await q.locator('.public-faq-topic').nth(2).evaluate(e=>e.scrollIntoView({behavior:'instant'}))
 await q.waitForTimeout(150)
 assert.equal(await links.nth(2).getAttribute('aria-current'),'location')
 const box=await q.locator('.public-faq-nav').boundingBox()
 assert.ok(box.y>=0&&box.y<150)

 console.log('OK',width)
 await q.close()
}
const reduced=await open('/',1440,900)
 await reduced.locator('.pv-menu-trigger').first().click()
 const link=reduced.locator('.pv-drawer-main a[href="/faq"]')
 await link.hover()
 assert.equal(await link.evaluate(e=>getComputedStyle(e).transform),'none')
 await link.click()
 await reduced.locator('.public-faq-nav').waitFor()
 await reduced.locator('.public-faq-nav a').last().click()
 await reduced.waitForFunction(()=>document.querySelector('.public-faq-nav a:last-child').ariaCurrent==='location')
 console.log('reduced motion & menu to FAQ OK')
}finally{await browser.close()}
