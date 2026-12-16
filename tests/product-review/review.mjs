import {launch,base,shot} from './probe.mjs'
const {browser,page}=await launch()
page.setDefaultTimeout(10000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const check=(v,m)=>{if(!v)throw new Error(m)}
async function go(route){
 await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:30000})
 await page.waitForSelector('main,.tv-site,.app-shell,.ac-narrow,h1',{timeout:8000}).catch(()=>{})
 if(route==='/')await page.locator('.tc-banner .tc-primary').click({timeout:4500}).catch(()=>{})
 await page.evaluate(()=>document.fonts.ready)
}
async function sizes(tag){
 for(const width of [1440,1024,768,390]){
  await page.setViewportSize({width,height:width===390?844:940})
  await shot(page,tag)
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Débordement '+tag+' '+width)
 }
 await page.setViewportSize({width:1440,height:940})
}
try{
 await go('/')
 await sizes('accueil')
 await shot(page,'page',true)
 await page.getByRole('button',{name:'Lire la consigne'}).click()
 await page.getByRole('button',{name:'Consulter la pièce'}).click()
 await page.getByText('Suivi des achats · Mars').waitFor()
 await page.getByRole('button',{name:'Revoir la reprise'}).click()
 await page.locator('.relay-inputs input').first().fill('6')
 check((await page.locator('.relay-cost output').innerText()).includes('150'),'Coût')
 await page.getByRole('button',{name:'Faire relire'}).click()
 await page.getByText('Vérifiez la consigne à deux.').waitFor()
 await go('/demo/')
 await page.waitForSelector('.app-shell')
 await sizes('assistant')
 const nav=async name=>page.locator('.sidebar .nav-item').filter({hasText:name}).first().click()
 await page.locator('.ops-priority-link').first().click()
 await page.locator('.ops-ledger').waitFor()
 await sizes('pilotage')
 const offset=await page.evaluate(()=>document.querySelector('.workspace-main').getBoundingClientRect().left-document.querySelector('.sidebar').getBoundingClientRect().right)
 console.log('Marge entre colonnes',offset)
 check(Math.abs(offset)<12,'Décalage de navigation')
 await page.getByRole('button',{name:'Masquer la navigation'}).last().click()
 await page.getByRole('button',{name:'Afficher la navigation'}).last().click()
 await page.locator('.ops-row').first().waitFor()
 const search=page.locator('.ops-search input')
 await search.fill('INEXISTANT_X')
 await page.getByText('Effacer les filtres').click()
 check(await page.locator('.ops-row').count()>0,'File vide')
 await page.emulateMedia({colorScheme:'dark'})
 await page.waitForSelector('.app-shell[data-theme=dark]')
 await sizes('sombre')
 await page.emulateMedia({colorScheme:'light'})
 await page.locator('.ops-row').filter({hasText:'Point à clarifier'}).first().click()
 await page.locator('.dossier-overview').waitFor()
 await nav(/Pilotage/)
 for(const name of ['Récents','Suivi du cabinet','Indicateurs','Calendrier']){
  const b=page.locator('.tw-view-tabs button').filter({hasText:name})
  if(await b.count()){await b.click();await shot(page,name.split(' ')[0])}
 }
 await page.locator('.agent-nav-tools summary').first().click().catch(()=>{})
 for(const tool of ['Reprise TVA','Matrice','Importer','À valider']){
  const b=page.locator('.sidebar button').filter({hasText:tool}).first()
  if(await b.isVisible()){await b.click();await shot(page,tool)}
 }
 for(const name of ['Passations','Consignes','Paramètres','Dossiers']){
  await nav(name); await shot(page,name)
 }
 const dossier=page.locator('main').getByText(/Atelier Lumière/).first()
 if(await dossier.count()){
  await dossier.click()
  await sizes('dossier')
  await page.locator('.ops-links button').first().click()
  check(await page.locator('.dossier-tabs [aria-selected=true]').getAttribute('aria-label')==='Documents de référence','Lien documents')
  for(const tab of await page.locator('.dossier-tabs button').all()){
   await tab.click()
   await shot(page,'detail-'+(await tab.innerText()).split(' ')[0])
  }
 }
 for(const [name,canCreate] of [['Thomas Bernard',false],['Nora Petit',true],['Camille Moreau',false]]){
   await page.locator('.sidebar .profile').click()
   await page.locator('.persona-list button').filter({hasText:name}).click()
   await page.locator('.sidebar .profile').filter({hasText:name}).waitFor()
   await nav(/Pilotage/)
   await page.locator('.ops-ledger').waitFor()
   check((await page.locator('.ops-head button').count()>0)===canCreate,'Droits de création '+name)
   check(!await page.locator('.ops-side').getByText('Activité récente').count(),'Journal global '+name)
   if(name==='Thomas Bernard')check(!await page.locator('.ops-row').getByText('Consigne à relire').count(),'Relecture lecteur')
   await shot(page,'role-'+name.split(' ')[0])
 }
} catch(e){console.error(e.message);await shot(page,'diagnostic');process.exitCode=1}
console.log('Exceptions',errors)
if(errors.length)process.exitCode=1
await browser.close()
