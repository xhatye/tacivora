import {launch,base,shot} from './probe.mjs'
import {readdir,writeFile} from 'node:fs/promises'
const {browser,page}=await launch()
const results=[],exceptions=[]
const guides=(await readdir('dist/ressources',{withFileTypes:true})).filter(d=>d.isDirectory()).map(d=>'ressources/'+d.name)
const routes=['tarifs','contact','aide','securite','faq','ressources','pilote','decouvrir','accord-traitement','confidentialite','conditions-vente','mentions-legales','inconnu',...guides]
page.on('pageerror',err=>exceptions.push({route:new URL(page.url()).pathname,reason:err.message.slice(0,100)}))
try{
 for(const route of routes){
  await page.goto(base+'/'+route+'/',{waitUntil:'domcontentloaded'})
  await page.locator('.tv-site h1').first().waitFor({timeout:8000})
  if(route==='tarifs')await page.locator('.tc-banner .tc-primary').click({timeout:4500}).catch(()=>{})
  await page.evaluate(()=>document.fonts.ready)
  for(const width of [1440,1024,768,390]){
   await page.setViewportSize({width,height:width===390?844:940})
   await page.waitForTimeout(100)
   const audit=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)}))
   results.push({route,width,...audit})
   if(width===1440||width===390)await shot(page,route.split('/').pop())
  }
 }
 console.log('Anomalies',results.filter(x=>x.h1!==1||x.overflow))
 console.log('Exceptions publiques',exceptions)
 if(results.some(x=>x.h1!==1||x.overflow)||exceptions.length)process.exitCode=1
 for(const route of ['connexion','inscription','demarrer','invitation','espace','compte']){
   await page.goto(base+'/'+route+'/',{waitUntil:'domcontentloaded'})
   await page.waitForTimeout(1100)
   await shot(page,route)
   if(route==='espace'){
     await page.locator('.ops-unavailable').waitFor({timeout:14500})
     await shot(page,'connexion-indisponible')
   }
 }
}finally{
 await writeFile('artifacts/product-review/routes.json',JSON.stringify({results,exceptions},null,2))
 await browser.close()
}
