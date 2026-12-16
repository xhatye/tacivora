import {build} from 'esbuild'
import {launch,base,shot} from './probe.mjs'
import assert from 'node:assert/strict'
const fixture=await build({stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import {createRoot} from 'react-dom/client'
import Guide from './src/CabinetOnboarding'
import OntologyPlan from './src/OntologyPlan'
import './src/styles.css'
import './src/neutral-theme.css'
import './src/operations-system.css'
import './src/operations-workspace.css'
const step=Number(location.search.slice(1))
const state={demo:true,tenant:{id:'qa',name:'Cabinet fictif'},user:{id:'demo',role:'admin',name:'Camille'},clients:[{id:'a',name:'Atelier Lumière',dataScope:'fictional'}],campaigns:[{id:'c',clientIds:['a']}],sources:[],members:[],cards:step<4?[]:[{id:'b',client:'a',title:'Collecte des pièces',content:'Consulter les justificatifs dans la GED.',sourceIds:[]}],tasks:[],points:[]}
localStorage.setItem('tacivora:onboarding:v2:qa:demo',JSON.stringify({step,clientId:'a',started:true}))
const action={type:'create_task',clientId:'a',title:'Contrôler la collecte',due:'2026-12-20',evidence:[]}
const result={questions:[],references:[],actions:[action],runId:'qa'}
createRoot(document.querySelector('#root')).render(step===6?
 <div className="app-shell" style={{padding:32,display:'block'}}><OntologyPlan result={result} data={state} mutate={async(path,method,payload)=>{window.confirmation=payload.confirmed}}/></div>:
 <Guide state={step===1?null:state} onRefresh={async()=>{}}/>)
`},define:{'import.meta.env':'{}'},jsx:'automatic',bundle:true,write:false,outdir:'out',loader:{'.woff2':'empty','.svg':'empty'},external:['/fonts/*','/brand/*']})
const {browser,page}=await launch()
try{
 const asset=ext=>fixture.outputFiles.find(f=>f.path.endsWith(ext)).text
 await page.route(base+'/fixture*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><div id=root></div>'}))
 await page.route(base+'/api/ontology/runs/qa',r=>r.fulfill({json:{status:'proposed'}}))
 for(const step of [1,2,3,4,5,6]){
  await page.goto(base+'/fixture?'+step)
  await page.addStyleTag({content:asset('.css')})
  await page.addScriptTag({content:asset('.js')})
  await page.locator(step===6?'.ontology-plan':'.ob-guide-card').waitFor({timeout:5000})
  for(const width of [1440,1024,768,390]){
   await page.setViewportSize({width,height:width===390?844:940})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   if(width===390||width===1440)await shot(page,'composant-'+step)
  }
  if(step===2){
    await page.getByText('Continuer avec ce dossier').click()
    await page.getByText('Étape 3 sur 5').waitFor({timeout:3000})
  }
  if(step===6){
   assert(!await page.evaluate(()=>window.confirmation))
   await page.locator('.ontology-plan .button').click()
   assert(await page.evaluate(()=>window.confirmation))
  }
 }
}finally{await browser.close()}
