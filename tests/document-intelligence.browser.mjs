import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('artifacts/staging-release/site');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff','.ico':'image/x-icon'};
const headers=Object.fromEntries((await readFile(join(root,'_headers'),'utf8')).split('\n').filter(l=>/^  [^:]+:/.test(l)).map(l=>{const i=l.indexOf(':');return [l.slice(2,i),l.slice(i+1).trim()]}));
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');let path=resolve(root,'.'+decodeURIComponent(url.pathname));
 if(path!==root&&!path.startsWith(root+sep))throw Error('bad path');
 if(url.pathname==='/demo'||url.pathname==='/demo/')path=join(root,'_workspace.html');
 else if(url.pathname==='/')path=join(root,'index.html');
 else if(!extname(path)){try{if((await stat(path)).isDirectory())path=join(path,'index.html')}catch{path+='.html'}}
 const body=await readFile(path);res.writeHead(200,{...headers,'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(body);
 }catch{res.writeHead(404,headers);res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
await mkdir('artifacts/document-intelligence-review',{recursive:true});
try{
 for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  await ctx.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  await ctx.addInitScript(()=>{localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done')});
  const page=await ctx.newPage();page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')console.log('Browser console:',m.text().slice(0,250))});
  await page.goto(origin+'/demo/',{waitUntil:'domcontentloaded'});
  const open=async(label)=>{if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();await page.getByRole('button',{name:label,exact:true}).click();const intro=page.locator('.section-intro');if(await intro.isVisible())await intro.getByRole('button',{name:'Commencer',exact:true}).click()};
  await open('Matrice');
  await page.locator('.mx-workspace').waitFor();
  await page.getByRole('button',{name:'Ajouter une ligne',exact:true}).click();
  await page.getByRole('dialog',{name:'Ajouter des lignes'}).getByRole('checkbox').first().check();
  await page.getByRole('button',{name:'Terminer',exact:true}).click();
  await page.getByRole('button',{name:'Analyser',exact:true}).click();
  await page.getByRole('button',{name:'Analyser',exact:true}).waitFor();
  await page.getByRole('button',{name:/À relire \(/}).click();
  const queue=page.getByRole('region',{name:'Cellules à relire'});
  assert.ok(await queue.getByRole('button').count()>0,'No reviewable result');
  await queue.getByRole('button').first().click();
  const review=page.getByRole('dialog',{name:'Passages utilisés'});
  await review.getByText('Réponse à relire').waitFor();
  await review.getByRole('button',{name:'Fermer les passages'}).click();
  await page.getByRole('button',{name:/À relire \(/}).click();
  await page.getByRole('button',{name:'Tableur',exact:true}).click();
  const grid=page.getByRole('region',{name:'Tableur de la matrice'});
  await grid.locator('canvas').first().waitFor();
  assert.equal(await page.locator('.mx-table-scroll').isVisible(),false);
  await page.screenshot({path:'artifacts/document-intelligence-review/'+name+'-tableur.png'});
  await page.getByRole('button',{name:'Vue détaillée',exact:true}).click();
  await page.locator('.mx-table-scroll').waitFor();
  await open('Chat');
  await page.getByRole('region',{name:'Conversation'}).waitFor();
  await page.locator('.chat-messages').waitFor();
  await page.screenshot({path:'artifacts/document-intelligence-review/'+name+'-chat.png'});
  assert.deepEqual(errors,[],'Page errors');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Page horizontal overflow');
  await ctx.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
