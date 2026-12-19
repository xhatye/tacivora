import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(resolve(process.env.TOOL_ROOT||'.','package.json'))('playwright')
const live=process.argv[2], origin=live||'https://www.tacivora.com',dir=process.env.PAGES_TREE||'../imac20'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try {
 const p=await b.newPage({locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!==origin||r.request().method()!=='GET')return r.abort()
  if(live)return r.continue()
  const file=resolve(dir,'.'+(u.pathname==='/'?'/index.html':u.pathname))
  return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
 })
 await p.addInitScript(()=>localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false})))
 const response=p.waitForResponse(r=>r.url().endsWith('/product/imac-silver.png'))
 const home=await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
 assert.ok((await home.body()).equals(fs.readFileSync(resolve(dir,'index.html'))))
 assert.ok((await (await response).body()).equals(fs.readFileSync(new URL('imac-silver.png',import.meta.url))))
 const hero=p.locator('.pv-home .pv-hero')
 await hero.locator('.tc-imac').waitFor()
 await p.waitForTimeout(1000)
 await p.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[1440,900],[1280,720],[1920,1080],[1024,768],[801,780],[768,1024],[390,844],[320,640]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>window.scrollTo(0,0))
  await p.waitForTimeout(230)
  const [a,c,h,overflow]=await hero.evaluate(async el=>{
   const box=async cls=>{let s=el.querySelector(cls),i=s.querySelector('img');await i.decode();let {x,y,width,height}=s.getBoundingClientRect();return [x,y,width,height,i.naturalWidth]}
   return [await box('.tc-imac'),await box('.tc-phone'),el.getBoundingClientRect().bottom,document.documentElement.scrollWidth-innerWidth]
  })
  console.log(width,...[a[2],c[2],h-a[1]-a[3],h-c[1]-c[3],overflow].map(Math.round))
  if([1440,390,801,320].includes(width))await hero.screenshot({path:'../imac-hero-'+width+'.png',animations:'disabled'})
  assert.ok(overflow<=0)
  assert.ok(a[4]===4000&&c[4]===2665&&Math.abs(a[2]/a[3]-2504/2139)<.001)
  assert.ok(a[0]>=0&&c[0]+c[2]<=width&&a[1]+a[3]<=h&&c[1]+c[3]<=h)
 }
 assert.deepEqual(errors,[])
} finally{await b.close()}
