import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try {
const p=await b.newPage({locale:'fr-FR',serviceWorkers:'block'})
p.setDefaultTimeout(12500)
const errors=[]
p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname.slice(0,90)])})
p.on('pageerror',e=>errors.push(e.message.slice(0,80)))
await p.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})))
await p.goto('https://www.tacivora.com/espace/',{waitUntil:'domcontentloaded'})
await p.waitForTimeout(3300)
console.log('fonts',await p.evaluate(()=>performance.getEntriesByType('resource').filter(x=>x.name.includes('.woff2')).map(x=>[new URL(x.name).pathname,x.responseStatus])))
await p.goto('https://www.tacivora.com/',{waitUntil:'domcontentloaded'})
await p.locator('.tg-launcher').first().click()
const input=p.locator('.tg-widget textarea:visible,.tg-widget input:visible').first()
await input.fill('Comment essayer la reprise TVA sans données client ?')
await input.press('Enter')
await p.waitForTimeout(3600)
console.log('widget',(await p.locator('.tg-widget').innerText()).slice(-450))
console.log('errors',errors.slice(0,5))
const link=p.locator('.tg-widget a[href="/demo/?parcours=tva"]').first()
await link.waitFor()
console.log('Lien TVA',await link.getAttribute('href'))
assert.deepEqual(errors,[])
}finally{await b.close()}
