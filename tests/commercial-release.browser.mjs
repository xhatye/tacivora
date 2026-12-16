import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {extname,join,resolve} from 'node:path';
import {chromium} from 'playwright';

// Run against a local build with no Clerk publishable key. All external traffic is blocked.
const dist=resolve(process.env.TACIVORA_BUILD_DIR||'dist');
const reference=process.env.TACIVORA_REFERENCE_SITE;
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(q,r)=>{
 try{
  const path=new URL(q.url,'http://127.0.0.1').pathname;
  const [base,p]=path.startsWith('/reference/')&&reference?[resolve(reference),path.slice('/reference'.length)]:[dist,path];
  let file=resolve(base,'.'+p);
  if(file!==base&&!file.startsWith(base+'/'))return r.writeHead(404).end();
  if((await stat(file)).isDirectory())file=join(file,'index.html');
  r.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(await readFile(file));
 }catch{return r.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
try{
 for(const [width,annual] of [[1440,false],[390,true]]){
  const c=await browser.newContext({viewport:{width,height:900},isMobile:width<500,serviceWorkers:'block'});const errors=[],attempts=[];
  await c.route('**/*',route=>{
   const request=route.request(),u=new URL(request.url());
   if(u.pathname.endsWith('/api/public/billing-offers'))return route.fulfill({json:{annual,pack:true}});
   if(request.method()!=='GET'||u.origin!==origin||u.pathname.startsWith('/api/')){attempts.push(u.pathname);return route.abort()}
   return route.continue();
  });
  const page=await c.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await Promise.all([page.waitForResponse(/billing-offers/),page.goto(origin+'/tarifs')]);
  await page.getByText('Formules pour les cabinets comptables.',{exact:true}).waitFor();
  if(annual)await page.getByText('Abonnement annuel',{exact:true}).waitFor();
  assert.equal(await page.locator('#offres article').count(),3);
  assert.deepEqual(await page.locator('#offres h2').allTextContents(),['Cabinet','Équipe','Groupe']);
  assert.deepEqual(await page.locator('#offres a').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),[
   '/inscription/?retour=offre-cabinet','/inscription/?retour=offre-equipe','mailto:contact@tacivora.com?subject=Tacivora%20%E2%80%94%20Groupe'
  ]);
  assert.equal(await page.getByText('Abonnement annuel',{exact:true}).count(),Number(annual));
  assert.equal(await page.getByText('Pack passation',{exact:true}).count(),0);
  assert.equal(await page.getByText('Passations illimitées',{exact:true}).count(),2);
  assert.equal(await page.locator('main').evaluate(el=>el.scrollWidth>document.documentElement.clientWidth),false);
  const faq=page.getByText('Quand serai-je débité ?', {exact:false}).first();
  await faq.click();await page.getByText('Vous réglez la première période à la souscription.',{exact:false}).waitFor({state:'visible'});
  if(reference){
   const refPage=await c.newPage();
   // Static archived content is only the comparison reference, never executable app code.
   const response=await c.request.get(origin+'/reference/tarifs');
   assert.equal(response.status(),200);
   const html=await response.text();
   const shop=html.match(/<section id="offres"[\s\S]*?<\/section><section id="comparer"[\s\S]*?<\/section>/)?.[0];
   assert.ok(shop);
   await refPage.setContent(shop);
   const capture=p=>p.locator('#offres article').evaluateAll(cards=>cards.map(a=>a.querySelector('h2').textContent));
   assert.deepEqual(await capture(refPage),await capture(page));
   await refPage.close();
  }
  await page.goto(origin+'/conditions-vente');
  await page.getByText('Version du 10 décembre 2026',{exact:true}).waitFor();
  assert.equal(await page.locator('main h2').count(),8);
  assert.equal(await page.getByText('Le Pack passation est retiré de la vente.',{exact:false}).count(),1);
  if(reference){
   const exact=await (await c.request.get(origin+'/reference/conditions-vente')).text();
   const overlay=await(await c.request.get(origin+'/reference/sales-terms-fabc8a9d81.js')).text();
   const exactMarkup=JSON.parse(overlay.match(/^const html=(".*?");\nfunction render/s)[1]);
   assert.ok(exact.includes('sales-terms-fabc8a9d81.js'));
   const record=markup=>page.evaluate(html=>{const e=new DOMParser().parseFromString(html,'text/html').querySelector('main');return {text:e.textContent.replace(/\s+/g,' '),links:Array.from(e.querySelectorAll('a'),a=>a.getAttribute('href'))}},markup);
   const local=await page.locator('main').evaluate(el=>el.outerHTML);
   assert.deepEqual(await record(local),await record(exactMarkup));
  }
  for(const path of ['/inscription/?retour=offre-pack','/connexion/?retour=offre-pack','/demo/?offre=pack','/espace/?billing=offers&offre=pack']){
   await page.goto(origin+path);await page.waitForURL(origin+'/tarifs#offres');
  }
  // Existing payments can still return on the private flow. No real sign-in is performed.
  await page.goto(origin+'/espace/?billing=offers&offre=pack&paiement=confirme');
  await page.getByText('La connexion est en cours d’activation.',{exact:true}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('paiement'),'confirme');
  assert.deepEqual(attempts,[]);assert.deepEqual(errors,[]);
  console.log('Commercial source:',width+'px',annual?'annual':'monthly','pricing, FAQ, terms and Pack routes verified offline');
  await c.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
