import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,join,sep} from 'node:path';
import assert from 'node:assert/strict';
const dir=resolve('artifacts/business-audit-release/site');
const qa=resolve('artifacts/business-audit-release/qa');await mkdir(qa,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.csv':'text/csv','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const asset=resolve(dir,'.'+(path==='/'?'/index.html':extname(path)?path:path.replace(/\/$/,'')+'.html'));
 if(!asset.startsWith(dir+sep)){res.writeHead(400).end();return}
 try{res.setHeader('content-type',mime[extname(asset)]??'application/octet-stream');res.end(await readFile(asset))}
 catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'});
try{
 for(const width of[390,1440]){
  const context=await browser.newContext({viewport:{width,height:950},acceptDownloads:true});const page=await context.newPage();const errors=[];const submissions=[];page.setDefaultTimeout(18000);page.on('pageerror',e=>errors.push(e.message));
  const visit=path=>page.goto(base+path,{waitUntil:'commit'});
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  const respond=(route,json,status=200)=>route.fulfill({status,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type'},json});
  await page.route(/business-config/,route=>respond(route,{intake:true,analytics:false,booking:'https://example.com/booking'}));
  await page.route(/business-intake/,route=>{
   submissions.push(route.request().postDataJSON());
   return respond(route,{received:true,...(route.request().url().includes('checklist')?{download:'/modeles/checklist-passation.csv'}:{})},202);
  });
  await visit('/');await page.getByRole('heading',{name:'Quand un collaborateur part, ses dossiers restent sous contrôle.'}).waitFor();
  await page.getByRole('heading',{name:'IA et connecteurs en préparation'}).waitFor();
  await page.getByRole('link',{name:'Réserver 20 minutes'}).first().waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'homepage horizontal overflow');
  await page.screenshot({path:join(qa,'home-'+width+'.png')});
  await visit('/pilote?utm_source=linkedin');
  await page.locator('[data-business-ready]').waitFor();
  await page.getByLabel('Nom du cabinet').fill('Cabinet fictif');
  await page.getByLabel('E-mail professionnel').fill('test@example.com');
  await page.getByLabel('Type d’essai').selectOption('real');
  await page.getByRole('button',{name:'Envoyer ma demande'}).click();
  await page.getByText('Votre demande a bien été reçue.').waitFor();
  assert.equal(submissions[0].channel,'linkedin');assert.equal(submissions[0].requested,'real');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'pilot horizontal overflow');
  await page.screenshot({path:join(qa,'pilot-'+width+'.png')});
  await visit('/ressources/modele-fiche-passation');
  await page.getByRole('heading',{name:'Modèle de fiche de passation en cabinet comptable'}).waitFor();
  await page.locator('[data-business-ready]').waitFor();
  await page.getByLabel('E-mail professionnel').fill('test@example.com');
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Télécharger la checklist'}).click();
  assert.equal((await download).suggestedFilename(),'checklist-passation.csv');
  await visit('/tarifs');await page.getByText(/149 € HT/).first().waitFor();
  await visit('/confidentialite');
  await page.getByRole('button',{name:'Refuser la mesure d’audience'}).click();
  await page.getByText('Votre refus est enregistré sur cet appareil.').waitFor();
  await page.reload({waitUntil:'commit'});
  await page.getByRole('button',{name:'Autoriser la mesure d’audience'}).waitFor();
  await page.route(/business-config/,route=>respond(route,{intake:false,analytics:false,booking:null}));
  await visit('/pilote');
  await page.getByText('Pour préparer votre essai, écrivez à', {exact:false}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Envoyer ma demande'}).count(),0);
  assert.deepEqual(errors,[]);await context.close();console.log('Business audit browser checks passed',width);
 }
}finally{await browser.close();server.closeAllConnections();server.close()}
