import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(resolve(process.env.TOOL_ROOT||'.','package.json'))('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
const dir=resolve(process.env.PAGES_TREE||'../clarity')
const live=process.argv[2]
const origin=live||'https://www.tacivora.com'
const expected='https://calendly.com/contact-tacivora/demo-tacivora'
const errors=[]
async function open(width,height){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'block'})
 p.setDefaultTimeout(13000)
 p.on('pageerror',e=>errors.push(e.message))
 const events=[],forms=[]
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),path=u.pathname
  if(u.hostname==='otsaxjkftuqkphcbjnlu.supabase.co'){
   const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'content-type','access-control-allow-methods':'GET,POST,OPTIONS'}
   if(r.request().method()==='OPTIONS')return r.fulfill({headers,status:204})
   if(path.endsWith('/business-config'))return live?r.continue():r.fulfill({headers,json:{intake:true,analytics:true,booking:null}})
   if(path.endsWith('/business-audience'))events.push(r.request().postDataJSON().event)
   if(path.endsWith('/business-intake/pilot'))forms.push(r.request().postDataJSON())
   return r.fulfill({headers,json:{received:true}})
  }
  if(u.origin!==origin||r.request().method()!=='GET'||path.includes('..'))return r.abort()
  if(live)return r.continue()
  const file=resolve(dir,'.'+({'/demo/':'/_demo-vat-dec16.html','/pilote':'/pilote.html','/':'/index.html'}[path]||path))
  return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
 })
 const response=await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:30000})
 assert.ok((await response.body()).equals(fs.readFileSync(resolve(dir,'index.html'))))
 await p.locator('#estimation').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(500)
 const primary=p.locator('.pv-hero-copy .pv-white')
 const secondary=p.locator('.pv-hero-guide')
 const links=p.locator('.pv-hero-guide,.pv-offer-copy a.pv-btn,.pv-final a.pv-glass')
 assert.deepEqual(await links.evaluateAll(a=>a.map(e=>e.href)),Array(3).fill(expected))
 for(const el of [primary,secondary]){
  const visible=await el.evaluate(e=>{const b=e.getBoundingClientRect();return [Math.round(b.bottom),e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))]})
  console.log(width,height,visible)
  assert.ok(visible[1],'CTA covered')
 }
 const ack=p.getByRole('button',{name:'Compris',exact:true});if(await ack.isVisible())await ack.click()
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 if(![390,1440].includes(width)){await p.close();return}
 assert.equal(await p.locator('.pv-hero-copy .pv-white').getAttribute('href'),'/demo/?parcours=tva')
 const net=()=>p.locator('#estimation output').innerText().then(s=>s.replace(/\s/g,''))
 assert.match(await net(),/2700€.*60h.*1210€/);await p.locator('#estimation select').selectOption('equipe')
 assert.match(await net(),/-290€/);const rate=p.locator('#estimation input').last()
 await rate.fill('101');assert.match(await net(),/Vérifiez/)
 await rate.fill('0');assert.match(await net(),/-2990€/)
 for(const s of await p.locator('#questions summary').all()){await s.click();assert.ok(await s.evaluate(el=>el.parentElement.open))}
 await p.locator('#essai-en-equipe').scrollIntoViewIfNeeded()
 await p.waitForTimeout(500)
 assert.equal(await p.locator('.cv-plans a:visible').count(),2)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await primary.click()
 await p.waitForURL(/parcours=tva/)
 await p.locator('.vd-list').getByRole('button',{name:'Ouvrir Atelier Lumière',exact:true}).click()
await p.getByRole('button',{name:'Voir la source',exact:true}).click()
await p.locator('select:visible').last().selectOption({label:'La facture fournisseur et le justificatif de l’avoir'})
await p.getByRole('button',{name:'Confirmer la prise en charge'}).click()
await p.waitForTimeout(500)
await p.locator('#reprise-terminee').waitFor()
await p.keyboard.press('Escape')
await p.locator('#reprise-terminee').waitFor({state:'detached'})
 const pilot=await p.goto(origin+'/pilote#preparer',{waitUntil:'domcontentloaded'})
 assert.ok((await pilot.body()).equals(fs.readFileSync(resolve(dir,'pilote.html'))))
 await p.locator('[data-business-intake=pilot]').waitFor()
 await p.waitForTimeout(600)
 assert.equal(await p.locator('.pw-actions [data-business-booking]').first().getAttribute('href'),expected)
 if(!live){
  const f=p.locator('form[data-business-intake=pilot]')
  await f.locator('[name=firm]').fill('Cabinet Test')
  await f.locator('[name=email]').fill('test@example.com')
  await f.locator('[type=submit]').click()
  await f.getByText('Votre demande a bien été reçue.').waitFor()
  assert.equal(forms.length,1)
 }
 console.log('OK',width,'calculator, FAQ, prices, TVA, pilot, Calendly')
 await p.close()
}
try{
 for(const [w,h] of live?[[1440,900],[390,844]]:[[1280,720],[1366,768],[375,667],[320,640],[390,844],[1440,900]])await open(w,h)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
