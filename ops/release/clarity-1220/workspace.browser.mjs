import {createRequire} from 'node:module'
const {chromium}=createRequire(resolve(process.env.TOOL_ROOT||'.','package.json'))('playwright')
import fs from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true})
const origin=process.argv[2]||'https://www.tacivora.com',dir=process.env.PAGES_TREE||'../clarity'
async function open(route='/demo/',width=1400,height=1000,deviceScaleFactor=1,theme='light',motion='reduce'){
 const p=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:motion,deviceScaleFactor,serviceWorkers:'block',locale:'fr-FR',timezoneId:'Europe/Paris',isMobile:width<500,hasTouch:width<500})
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>console.log('error',e.message.slice(0,120)))
 await p.route('**/*',r=>{const u=new URL(r.request().url()),path=u.pathname
 if(u.origin!==origin||r.request().method()!=='GET'||path.includes('..'))return r.abort()
 if(process.argv[2])return r.continue()
 const file=resolve(dir,'.'+(path==='/demo/'?'/_demo-vat-dec16.html':path==='/faq'?'/faq.html':path==='/'?'/index.html':path))
 return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()})
 await p.addInitScript(theme=>{
 sessionStorage.setItem('tacivora:demo-persona:v1','user-lea')
 localStorage.setItem('tacivora:workspace-theme',theme)
 localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done')
 localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}))
 },theme)
 const res=await p.goto(origin+route,{waitUntil:'domcontentloaded',timeout:30000})
 assert.ok((await res.body()).equals(fs.readFileSync(resolve(dir,'_demo-vat-dec16.html'))),'demo HTML')
 await p.locator(route==='/faq'?'.public-faq':route==='/'?'.pv-home':'.app-shell').waitFor({timeout:15000})
 await p.waitForTimeout(760)
 for(const name of ['Compris','Passer la visite']){const el=btn(p,name);if(await el.isVisible())await el.click()}
 await p.evaluate(()=>document.fonts.ready)
 return p
}
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
async function nav(p,name){let m=btn(p,'Ouvrir la navigation');if(await m.isVisible())await m.click();await btn(p.locator('#workspace-sidebar'),name).click()}
async function dossier(p){await nav(p,'Dossiers clients');await p.locator('.desk-client-library').getByRole('button',{name:/Atelier Lumière/}).click();await p.getByRole('heading',{name:'Atelier Lumière',exact:true}).waitFor()}
try{for (const w of [1440,390]){
 const p=await open('/demo/',w,900,1,w===390?'dark':'light')
 const clean=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await clean()
 await p.getByRole('tab',{name:'Consignes',exact:true}).click()
 assert.equal(await p.locator('.product-home-recent header').count(),0)
 if(w===1440){await btn(p,'Ouvrir le chat latéral').click(); const full=btn(p,'Ouvrir le chat en plein écran');await full.locator('svg.lucide-maximize').waitFor();await full.click();await p.locator('#workspace-chat-dock.workspace-chat-page').waitFor();await clean()}await nav(p,'Passations')
 assert.doesNotMatch(await p.locator('main').innerText(),/Dépassée/)
 await nav(p,'Paramètres du cabinet')
 if(w===390)await p.locator('.cabinet-settings-select select').selectOption('usage');else await btn(p,'Usage de l’IA').click()
 await p.getByRole('heading',{name:'Modèles IA'}).waitFor()
 await btn(p,'Utilisation et limites').click()
 await clean()
 await dossier(p)
 await p.locator('button').filter({hasText:'Documents de référence'}).first().click()
 const box=p.locator('.dossier-connections')
 const examples=box.getByRole('button',{name:'Ajouter un exemple'})
 await examples.first().waitFor()
 assert.equal(await examples.count(),6)
 for(let i=0;i<6;i++){
  await examples.nth(i).click()
  await p.waitForFunction(n=>JSON.parse(localStorage.getItem('tacivora:fictional-demo:v1')||'{}').sources?.length===n,27+i)
  await clean()
 }
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('tacivora:fictional-demo:v1')||'{}').sources?.length),32);console.log(w,"OK")
 await p.close()
}}finally{await browser.close()}
