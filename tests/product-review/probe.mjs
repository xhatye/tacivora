import {chromium} from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'
import {existsSync} from 'node:fs'
import {createStore} from '../../server/store.mjs'
import {createApp} from '../../server/app.mjs'
export async function launch(){
 const store=createStore(':memory:')
 const staticDir=path.resolve('dist')
 const api=createApp(store,{demo:true,staticDir}).listen(Number(port),'127.0.0.1')
 console.log('Local', (await fetch(base)).status)
 const local=path.resolve('capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe')
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM||(existsSync(local)?local:undefined)})
 browser.on('disconnected',()=>{api.close();store.close()})
 const page=await browser.newPage({viewport:{width:1440,height:940},reducedMotion:'reduce'})
 page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),new URL(r.url()).pathname)})
 page.on('pageerror',err=>console.log('error',err.message.slice(0,200)))
 page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,180))})
 await page.route('**/*',async r=>{
   if(!r.request().url().startsWith(base+'/'))return r.abort()
   try{await r.fulfill({response:await r.fetch({timeout:15000,maxRedirects:0})})}
   catch(error){console.log(error.message.slice(0,100));await r.abort()}
 })
 return {page,browser}
}
const port=process.env.QA_PORT||5398
export const base='http://127.0.0.1:'+port
export async function shot(page,tag,fullPage=false){
 const folder='artifacts/product-review/'+(process.argv[2]||'local')
 await fs.mkdir(folder,{recursive:true})
 await page.waitForTimeout(380)
 const size=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,document.body.scrollHeight])
 console.log(tag,size,(await page.locator('body').innerText()).slice(0,180))
 await page.screenshot({path:folder+'/'+tag+'-'+size[0]+'.png',fullPage,timeout:25000})
}
