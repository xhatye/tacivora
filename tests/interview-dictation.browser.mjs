import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=process.env.TACIVORA_TEST_ROOT||'http://127.0.0.1:4199';
const server=process.env.TACIVORA_TEST_ROOT?null:await createServer({server:{host:'127.0.0.1',port:4199,strictPort:true,watch:{ignored:['**/artifacts/**','**/capture/**']}},optimizeDeps:{entries:['workspace.html']},plugins:[{name:'workspace-test-entry',configureServer(server){server.middlewares.use((req,_res,next)=>{if(req.url?.startsWith('/demo/'))req.url='/workspace.html';next()})}}]});
await server?.listen();
const browser=await chromium.launch({headless:true,executablePath:'capture/test-browser/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const folder=process.env.TACIVORA_QA_DIR||'artifacts/interview-dictation-qa';await mkdir(folder,{recursive:true});
const report=[];
try{
 for(const width of [1440,768,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();
  page.setDefaultTimeout(15000);const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/same key|unique.*key/i.test(m.text()))errors.push(m.text())});
  await context.addInitScript(theme=>{
   sessionStorage.setItem('tacivora:demo-persona:v1','user-lea');localStorage.setItem('tacivora:workspace-theme',theme);
   localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
   localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
  },theme);
  try{
   await page.goto(root+'/demo/',{waitUntil:'domcontentloaded'});await page.locator('.home-search').waitFor();
   const icons=await page.locator('.tw-view-tabs>button>svg').evaluateAll(nodes=>nodes.map(n=>({display:getComputedStyle(n).display,width:n.getBoundingClientRect().width})));
   assert.equal(icons.length,4);assert(icons.every(i=>i.display!=='none'&&i.width>=12&&i.width<=16));
   if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();
   await page.getByRole('button',{name:'Dossiers clients',exact:true}).click();
   await page.locator('.tw-td-title').filter({hasText:'Atelier Lumière'}).click();
   await page.getByRole('button',{name:'Compléter l’entretien',exact:true}).click();
   const dialog=page.getByRole('dialog',{name:'Compléter l’entretien de passation',exact:true});await dialog.waitFor();
   const steps=dialog.getByRole('navigation',{name:'Blocs de l’entretien'});
   const answer=dialog.locator('.interview-question textarea');
   await answer.fill('Camille suit ce dossier. Thomas prend le relais pendant son absence.');
   const initialMics=await dialog.locator('.field-mic').count();assert(initialMics>=2);
   const mission=dialog.locator('.interview-toolbar select');
   for(const value of await mission.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value))){
    await mission.selectOption(value);assert((await answer.inputValue()).startsWith('Camille suit'));
    assert.equal(await dialog.locator('.field-mic').count(),initialMics);
   }
   await mission.selectOption('general');
   for(let i=0;i<8;i++){
    await steps.getByRole('button',{name:/Cycle de travail/}).click();
    await steps.getByRole('button',{name:/Contexte/}).click();
    assert.equal(await dialog.locator('.field-mic').count(),initialMics);
    assert.equal(await dialog.locator('.voice-input,.chat-voice').count(),0);
    assert.equal(await dialog.locator('.hw-adaptive').count(),1);
    assert((await answer.inputValue()).startsWith('Camille suit'));
   }
   const metrics=await dialog.evaluate(node=>{
    const current=node.querySelector('.interview-steps .active'),style=getComputedStyle(current);
    const heading=node.querySelector('.interview-question h3'),main=node.querySelector('.interview-question'),details=node.querySelector('.hw-adaptive');
    return {width:node.getBoundingClientRect().width,scrollWidth:node.querySelector('.workspace-dialog-body').scrollWidth,bodyWidth:node.querySelector('.workspace-dialog-body').clientWidth,headingSize:parseFloat(getComputedStyle(heading).fontSize),selected:{color:style.color,background:style.backgroundColor,image:style.backgroundImage},sideBySide:details.getBoundingClientRect().left>main.getBoundingClientRect().left+main.getBoundingClientRect().width-1,footerBottom:node.querySelector('.workspace-dialog-footer').getBoundingClientRect().bottom};
   });
   assert(metrics.scrollWidth<=metrics.bodyWidth+1);assert(metrics.headingSize<=22);assert(metrics.footerBottom<=900);
   assert.equal(metrics.selected.image,'none');
   await page.screenshot({path:folder+'/questions-'+width+'-'+theme+'.png',fullPage:true});
   if(width===1440){assert(metrics.sideBySide);assert(metrics.width>=1100);assert((await dialog.locator('.workspace-dialog-body').evaluate(n=>n.scrollHeight-n.clientHeight))<=2)}
   const linear=n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4};
   const lum=color=>{const [r,g,b]=color.match(/[\d.]+/g).slice(0,3).map(Number).map(linear);return .2126*r+.7152*g+.0722*b};
   const l1=lum(metrics.selected.color),l2=lum(metrics.selected.background),contrast=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);assert(contrast>=4.5);
   await dialog.locator('.interview-question .field-mic').click();
   await dialog.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   await dialog.locator('.hw-adaptive .field-mic').first().click();
   assert.equal(await dialog.locator('.chat-voice').count(),1);
   assert.equal(await dialog.locator('.interview-question .chat-voice').count(),0);
   assert.equal(await dialog.locator('.hw-adaptive .chat-voice').count(),1);
   await steps.getByRole('button',{name:/Cycle de travail/}).click();
   assert.equal(await dialog.locator('.chat-voice').count(),0);
   await steps.getByRole('button',{name:/Contexte/}).click();
   let calls=0;
   await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,async route=>{
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});calls++;
    return route.fulfill({status:200,headers,json:{engine:'ai',transcript:'Les coordonnées professionnelles sont dans la fiche contact du dossier.'}});
   });
   await dialog.locator('.interview-question .field-mic').click();await dialog.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   if(width===1440&&theme==='dark')await answer.fill('Camille suit ce dossier. Thomas prend le relais pendant son absence. Dernière précision saisie pendant la dictée.');
   await page.waitForFunction(()=>Number(document.querySelector('.interview-dialog .chat-voice progress')?.value)>=1);
   await dialog.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.interview-question textarea')?.value.includes('Les coordonnées professionnelles'));
   assert.equal(calls,1);assert.equal(await dialog.locator('.chat-voice').count(),0);
   if(width===1440&&theme==='dark')assert((await answer.inputValue()).includes('Dernière précision saisie pendant la dictée.'));
   await dialog.getByText(/Enregistré à/).waitFor();
   await steps.getByRole('button',{name:/Cycle de travail/}).click();assert.equal(await answer.inputValue(),'');
   await steps.getByRole('button',{name:/Contexte/}).click();assert((await answer.inputValue()).includes('Les coordonnées professionnelles'));
   if(width===1440&&theme==='dark'){
    const before=await answer.inputValue();let release,finished;
    const gate=new Promise(resolve=>{release=resolve}),done=new Promise(resolve=>{finished=resolve});
    await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,async route=>{
     if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type'}});
     await gate;
     try{await route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{engine:'ai',transcript:'Texte retardé à ne pas insérer.'}})}catch{}finally{finished()}
    });
    await dialog.locator('.interview-question .field-mic').click();await dialog.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
    await page.waitForFunction(()=>Number(document.querySelector('.interview-dialog .chat-voice progress')?.value)>=1);
    const requested=page.waitForRequest(r=>r.url().includes('/api/public/demo-transcribe')&&r.method()==='POST');
    await dialog.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();await requested;
    await steps.getByRole('button',{name:/Cycle de travail/}).click();release();await done;
    assert.equal(await answer.inputValue(),'');await steps.getByRole('button',{name:/Contexte/}).click();assert.equal(await answer.inputValue(),before);
    await page.unroute(/\/api\/public\/demo-transcribe(?:\?|$)/);
    await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,route=>route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type'},json:{engine:'ai',transcript:'Les coordonnées professionnelles sont dans la fiche contact du dossier.'}}));
   }
   await page.screenshot({path:folder+'/entretien-'+width+'-'+theme+'.png',fullPage:true});
   await dialog.getByRole('button',{name:'Fermer',exact:true}).click();
   await page.reload();await page.locator('.home-search').waitFor();
   if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();
   await page.getByRole('button',{name:'Dossiers clients',exact:true}).click();await page.locator('.tw-td-title').filter({hasText:'Atelier Lumière'}).click();
   await page.getByRole('button',{name:'Compléter l’entretien',exact:true}).click();
   assert((await answer.inputValue()).includes('Les coordonnées professionnelles'));
   await dialog.getByRole('button',{name:'Fermer',exact:true}).click();
   await page.locator('.sw-create>summary').click();await page.getByRole('button',{name:'Une consigne',exact:true}).click();
   const note=page.getByRole('dialog',{name:'Ajouter une consigne',exact:true});
   await note.getByRole('combobox').first().selectOption({label:'Atelier Lumière'});
   assert.equal(await note.locator('.field-mic').count(),1);assert.equal(await note.locator('.voice-input').count(),0);
   await note.getByRole('button',{name:'Dicter dans ce champ'}).click();await note.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.instruction-modal .chat-voice progress')?.value)>=1);
   await note.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.instruction-modal textarea')?.value.includes('Les coordonnées professionnelles'));
   assert(await note.getByRole('button',{name:'Enregistrer la fiche',exact:true}).isEnabled());
   await note.getByRole('combobox').first().selectOption({label:'Maison Rivage'});
   assert.equal(await note.locator('.field-mic').count(),1);
   await page.screenshot({path:folder+'/consigne-'+width+'-'+theme+'.png',fullPage:true});
   await note.getByRole('button',{name:'Annuler',exact:true}).click();
   await page.getByRole('tab',{name:'Consignes',exact:true}).click();await page.locator('.dossier-instruction').first().click();
   const card=page.locator('.card-review-dialog');await card.getByRole('button',{name:'Modifier la fiche',exact:true}).click();
   const editor=card.getByRole('textbox',{name:'Contenu de la fiche',exact:true});await editor.waitFor();const original=await editor.innerText();
   assert.equal(await card.locator('.field-mic').count(),1);assert.equal(await card.locator('.voice-input').count(),0);
   await card.getByRole('button',{name:'Dicter dans ce champ'}).click();await card.getByRole('button',{name:'Arrêter l’enregistrement'}).waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('.card-review-dialog .chat-voice progress')?.value)>=1);
   await card.getByRole('button',{name:'Transcrire l’audio',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('.card-review-dialog .tiptap')?.textContent.includes('Les coordonnées professionnelles'));
   assert((await editor.innerText()).startsWith(original));assert.equal(await card.locator('.field-mic').count(),1);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:folder+'/fiche-'+width+'-'+theme+'.png',fullPage:true});
   await card.getByRole('button',{name:'Annuler',exact:true}).click();await card.getByRole('button',{name:'Fermer',exact:true}).click();
   assert.deepEqual(errors,[]);report.push({width,theme,metrics,contrast,repeatedSwitches:16,dictation:true,persistence:true,cancelOnSwitch:true});
   console.log('Interview verified',width,theme);
  }catch(error){await page.screenshot({path:folder+'/failure-'+width+'-'+theme+'.png',fullPage:true});throw error}
  finally{await context.close()}
 }
 await writeFile(folder+'/report.json',JSON.stringify({root,checks:report},null,2));
}finally{await browser.close();await server?.close()}
