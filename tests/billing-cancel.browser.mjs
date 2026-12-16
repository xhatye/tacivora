import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const {outputFiles}=await build({
 stdin:{contents:`import {createRoot} from 'react-dom/client';
 import BillingControls from './src/BillingControls';
 createRoot(document.querySelector('main')).render(<BillingControls selected="essentiel" realDataAccess="preparing"/>);`,
  loader:'tsx',resolveDir:process.cwd()},
 bundle:true,write:false,platform:'browser',format:'esm',jsx:'automatic',loader:{'.css':'empty'},
 define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':'undefined','process.env.NODE_ENV':'"production"'},
});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
try{
 for(const [name,q,annual,expected] of [
  ['annual return','&paiement=annule&periodicite=an',true,'year'],
  ['monthly return','&paiement=annule&periodicite=mois',true,'month'],
  ['legacy cancel URL','&paiement=annule',true,''],
  ['annual feature disabled after checkout','&paiement=annule&periodicite=an',false,''],
  ['not a cancel return','&periodicite=an',true,'month'],
 ]){
  const c=await browser.newContext();const posts=[],unexpected=[];
  await c.route('**/*',async r=>{
   const request=r.request(),url=new URL(request.url());
   if(url.origin!=='https://billing.test'){unexpected.push(url.origin);return r.abort()}
   if(url.pathname==='/espace')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main></main><script type="module" src="/fixture.js"></script>'});
   if(url.pathname==='/fixture.js')return r.fulfill({contentType:'text/javascript',body:outputFiles[0].text});
   if(url.pathname==='/api/billing')return r.fulfill({json:{configured:true,mode:'test',status:'none',termsVersion:'test',plans:{
     essentiel:{name:'Cabinet',amount:14900,annualAmount:annual?149000:undefined,clients:150,campaigns:null,users:5},
   }}});
   if(url.pathname==='/api/billing/checkout'){
    posts.push(request.postDataJSON());return r.fulfill({status:409,json:{error:'Mock captured checkout; no payment initiated.'}});
   }
   if(url.pathname==='/favicon.ico')return r.fulfill({status:204});
   unexpected.push(url.pathname);return r.abort();
  });
  const p=await c.newPage();
  try{
   await p.goto('https://billing.test/espace?billing=offers&offre=essentiel'+q);
   const button=p.getByRole('button',{name:'Ouvrir le paiement de test'});
   await button.waitFor();
   const period=p.getByLabel('Périodicité');
   assert.equal(await period.inputValue(),expected,name);
   if(expected===''){
    assert.equal(await button.isDisabled(),true,name);
    assert.equal(await p.locator('.billing-price').count(),0,name);
    if(!annual)await p.getByText('La facturation annuelle n’est plus disponible.',{exact:false}).waitFor();
    assert.deepEqual(posts,[]);
    await period.selectOption('month');
   }
   assert.equal(await button.isEnabled(),true,name);
   const price=p.locator('.billing-price');
   assert.match(await price.innerText(),expected==='year'?/1490 € HT.*\/ an/:/149 € HT.*\/ mois/);
   await button.click();
   await p.getByRole('alert').getByText('Mock captured checkout; no payment initiated.').waitFor();
   assert.deepEqual(posts,[{plan:'essentiel',interval:expected||'month'}],name);
   assert.deepEqual(unexpected,[]);
   console.log('Verified',name);
  }finally{await c.close()}
 }
}finally{await browser.close()}
