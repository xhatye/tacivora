import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const server=await createServer({
  server:{host:'127.0.0.1',port:4195,strictPort:true,watch:{ignored:['**/artifacts/**','**/capture/**','**/research/**']}},
  optimizeDeps:{entries:['index.html']},
});
await server.listen();
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const root='http://127.0.0.1:4195';
const seed=JSON.parse(await readFile('src/demo-seed.json','utf8'));
const card=seed.cards.find(item=>item.client==='client-atelier'&&item.title==='Collecte des justificatifs');
const source=seed.sources.find(item=>item.id===card.sourceIds[0]);
const quote=card.content.split(' ». ')[0]+' ».';
const folder='artifacts/knowledge-workspace-qa';
await mkdir(folder,{recursive:true});

async function openWorkspace(page,name,width){
  if(width<=900)await page.getByRole('button',{name:'Ouvrir la navigation'}).click();
  await page.getByRole('button',{name,exact:true}).click();
}

async function verifyVoiceQuestion(page,width){
  const composer=page.locator('.chat-compose-field');
  const mic=composer.getByRole('button',{name:'Dicter une question'});
  const voice=composer.getByRole('group',{name:'Question vocale'});
  const transcribe=voice.getByRole('button',{name:'Transcrire l’audio'});
  const send=composer.getByRole('button',{name:'Envoyer la question'});
  const stop=voice.getByRole('button',{name:'Arrêter l’enregistrement'});
  const field=composer.getByRole('textbox',{name:'Votre question sur le dossier'});
  const question='Où classer le relevé audio de l’essai ?';
  const corrected='Où classer le relevé bancaire de l’essai ?';
  const longQuestion='Vérifier les relevés de l’atelier. '.repeat(35).trim();
  let transmissions=0;
  await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,async route=>{
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    const payload=route.request().postDataJSON();
    assert.equal(payload.audioConsent,true);
    assert.equal(Buffer.from(payload.audio,'base64').toString('ascii',0,4),'RIFF');
    transmissions++;
    if(transmissions===1)return route.fulfill({status:429,headers,json:{error:'La transcription est momentanément limitée.'}});
    const transcript=transmissions===2?question:longQuestion;
    return route.fulfill({status:200,headers,json:{engine:'ai',transcript}});
  });
  await mic.scrollIntoViewIfNeeded();
  const before=await composer.boundingBox();
  await mic.click();
  await stop.waitFor();
  const during=await composer.boundingBox();
  assert.equal(during.width,before.width);
  assert.equal(during.height,before.height);
  assert.equal(await field.isVisible(),false);
  assert.equal(await voice.getByRole('checkbox').count(),0);
  assert.equal(await voice.getByText('Question vocale',{exact:true}).count(),0);
  assert.equal(await transcribe.isEnabled(),true);
  await page.waitForFunction(()=>Number(document.querySelector('.chat-voice progress')?.value)>=1);
  await composer.screenshot({path:folder+'/question-vocale-'+width+'.png'});
  await stop.click();
  await stop.waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('.chat-voice .send-button:enabled'));
  assert.equal(transmissions,0);
  await transcribe.click();
  await voice.getByRole('alert').filter({hasText:'La transcription est momentanément limitée.'}).waitFor();
  await transcribe.click();
  await field.waitFor();
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Votre question sur le dossier');
  assert.equal(await field.inputValue(),question);
  assert.equal(await page.locator('.user-question').getByText(question,{exact:true}).count(),0);
  await field.fill(corrected);
  await send.click();
  await page.locator('.user-question').getByText(corrected,{exact:true}).waitFor();
  assert.equal(transmissions,2);

  await field.fill('Une précision supplémentaire.');
  await mic.click();
  await stop.waitFor();
  await voice.getByRole('button',{name:'Annuler la dictée'}).click();
  await mic.waitFor();
  assert.equal(await field.inputValue(),'Une précision supplémentaire.');
  assert.equal(transmissions,2);
  await field.clear();

  await mic.click();
  await stop.waitFor();
  await page.waitForFunction(()=>Number(document.querySelector('.chat-voice progress')?.value)>=1);
  await transcribe.click();
  await field.waitFor();
  assert.equal(await field.inputValue(),longQuestion);
  assert.equal(await send.isEnabled(),false);
  await field.press('Enter');
  assert.equal(await field.inputValue(),longQuestion);
  assert.equal(await page.locator('.user-question').getByText(longQuestion,{exact:true}).count(),0);
  assert.equal(transmissions,3);
  await page.unroute(/\/api\/public\/demo-transcribe(?:\?|$)/);
}

async function verify(width,height){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await context.addInitScript(()=>{
    localStorage.setItem('tacivora_cookie_notice_v1',JSON.stringify({version:1,savedAt:Date.now(),optionalCookies:false}));
    localStorage.setItem('tacivora:tour:v1:demo:demo-conseil:user-lea:admin','done');
  });
  await page.route(/\/api\/public\/demo-answer(?:\?|$)/,async route=>{
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    assert.equal(route.request().postDataJSON().client,card.client);
    return route.fulfill({status:200,headers,json:{engine:'ai',status:'answered',answer:quote,
      citations:[{cardId:card.id,version:card.version,title:card.title,excerpt:quote,sourceIds:card.sourceIds}]}});
  });
  assert((await page.goto(root+'/demo/',{waitUntil:'domcontentloaded',timeout:45000})).ok());
  await openWorkspace(page,'Recherche sourcée',width);
  await page.getByRole('button',{name:'Où trouver les justificatifs en attente ?'}).click();
  const citation=page.locator('.answer-sources button').first();
  await citation.click();
  const preview=page.getByRole('complementary',{name:'Fiche citée'});
  await preview.waitFor();
  assert.equal(await preview.locator('mark').textContent(),quote);
  assert(await page.getByRole('region',{name:'Conversation'}).isVisible());
  await page.locator('.assistant-layout').screenshot({path:folder+'/citation-'+width+'.png'});
  await preview.getByRole('button',{name:'Ouvrir la fiche'}).click();
  const cardDialog=page.getByRole('dialog',{name:card.title,exact:true});
  await cardDialog.getByRole('button',{name:'Fermer',exact:true}).click();
  await preview.getByRole('button',{name:'Fermer l’aperçu'}).click();
  assert.equal(await citation.evaluate(e=>e===document.activeElement),true);
  await verifyVoiceQuestion(page,width);
  await openWorkspace(page,'Dossiers clients',width);
  await page.locator('.tw-td-title').filter({hasText:'Atelier Lumière'}).click();
  await page.getByRole('tab',{name:'Documents de référence',exact:true}).click();
  const sourceButton=page.locator('.source-row button').filter({hasText:source.name}).first();
  await sourceButton.click();
  const sourceDialog=page.getByRole('dialog',{name:source.name,exact:true});
  await sourceDialog.getByText('Sélectionner un passage au clavier',{exact:true}).click();
  const text=sourceDialog.getByRole('textbox',{name:'Texte source à sélectionner'});
  async function annotate(end,note,tag){
    await text.evaluate((element,end)=>{
      element.focus();
      element.setSelectionRange(0,end-1,'forward');
    },end);
    await text.press('Shift+ArrowRight');
    await sourceDialog.getByRole('button',{name:'Annoter la sélection'}).click();
    await sourceDialog.getByRole('textbox',{name:'Note',exact:true}).fill(note);
    await sourceDialog.getByRole('textbox',{name:'Étiquettes'}).fill(tag);
    await sourceDialog.getByRole('button',{name:'Enregistrer',exact:true}).click();
    await sourceDialog.locator('.source-passage-list').getByText(note,{exact:true}).waitFor();
  }
  await annotate(18,'Contrôle du vendredi','Collecte');
  await annotate(28,'À revoir en équipe','Contrôle');
  await sourceDialog.getByRole('button',{name:'Fermer',exact:true}).click();
  await page.getByText('Passages annotés',{exact:true}).click();
  await page.getByLabel('Filtrer les passages par étiquette').selectOption('Collecte');
  await page.getByText('Contrôle du vendredi',{exact:true}).waitFor();
  assert.equal(await page.getByText('À revoir en équipe',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Par thème',exact:true}).click();
  const collection=page.getByRole('region',{name:'Collecte',exact:true});
  const controls=page.getByRole('region',{name:'Contrôle',exact:true});
  await collection.getByText('Contrôle du vendredi',{exact:true}).waitFor();
  if(width>900){
    const grip=collection.getByRole('button',{name:'Glisser vers un autre thème'});
    await grip.scrollIntoViewIfNeeded();
    const handle=await grip.boundingBox();
    const target=await controls.boundingBox();
    await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);
    await page.mouse.down();
    await page.mouse.move(target.x+30,target.y+30,{steps:14});
    await page.mouse.up();
  }else{
    await collection.getByRole('combobox').selectOption('contrôle');
  }
  await controls.getByText('Contrôle du vendredi',{exact:true}).waitFor();
  await page.locator('.dossier-passages').screenshot({path:folder+'/passages-'+width+'.png'});
  await page.reload({waitUntil:'domcontentloaded'});
  await openWorkspace(page,'Dossiers clients',width);
  await page.locator('.tw-td-title').filter({hasText:'Atelier Lumière'}).click();
  await page.getByRole('tab',{name:'Documents de référence',exact:true}).click();
  await page.getByText('Passages annotés',{exact:true}).click();
  await page.getByLabel('Filtrer les passages par étiquette').selectOption('Contrôle');
  const persisted=page.locator('.source-passage-list li').filter({hasText:'Contrôle du vendredi'});
  await persisted.getByRole('button').click();
  await sourceDialog.locator('mark').waitFor();
  assert.equal(await sourceDialog.locator('mark').textContent(),source.text.slice(0,18));
  await sourceDialog.getByRole('button',{name:'Fermer',exact:true}).click();
  await page.getByRole('tab',{name:'Consignes',exact:true}).click();
  await page.getByRole('button',{name:new RegExp(card.title)}).first().click();
  await cardDialog.getByRole('button',{name:'Modifier la fiche'}).click();
  const editor=page.getByRole('textbox',{name:'Contenu de la fiche'});
  await editor.fill('Vérification mensuelle');
  await editor.press('Control+a');
  await page.getByRole('button',{name:'Gras',exact:true}).click();
  await page.getByRole('button',{name:'Enregistrer le brouillon'}).click();
  await cardDialog.locator('.card-rich-content strong').waitFor();
  assert.equal(await cardDialog.locator('.card-rich-content strong').textContent(),'Vérification mensuelle');
  await cardDialog.getByRole('button',{name:'Fermer',exact:true}).click();
  await openWorkspace(page,'Accueil',width);
  const instruction='Vérifier les relevés de banque. Prévenir Camille si une pièce manque.';
  const title=width>900?'Les relevés de banque':'Vérifier les relevés de banque';
  const action='Vérifier les relevés de banque.';
  let suggestions=0;
  await page.route(/\/api\/public\/demo-instruction(?:\?|$)/,async route=>{
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    assert.deepEqual(route.request().postDataJSON(),{content:instruction,fictionalConsent:true,client:'client-atelier',persona:'user-lea'});
    suggestions++;
    return route.fulfill({status:200,headers,json:{title,category:'controls',action,engine:'ai'}});
  });
  const notice=page.locator('.toast').getByRole('button',{name:'Fermer'});
  if(await notice.isVisible())await notice.click();
  await page.screenshot({path:folder+'/accueil-'+width+'.png'});
  await page.locator('.home-search').getByRole('button',{name:'Écrire une consigne'}).click();
  const capture=page.getByRole('dialog',{name:'Ajouter une consigne'});
  await capture.getByRole('combobox',{name:'Dossier',exact:true}).selectOption('client-atelier');
  await capture.getByRole('textbox',{name:'Consigne à transmettre'}).fill(instruction);
  await capture.getByText('Contrôles · À relire').waitFor();
  assert.equal(suggestions,0);
  if(width>900){
    await capture.getByRole('button',{name:'Classer avec l’IA'}).click();
    await capture.getByText(title,{exact:true}).waitFor();
    assert.equal(suggestions,1);
    await capture.getByRole('checkbox',{name:/Ajouter une action/}).check();
    assert.equal(await capture.getByRole('textbox',{name:'Action à faire'}).inputValue(),action);
  }
  await page.screenshot({path:folder+'/capture-'+width+'.png'});
  await capture.getByRole('button',{name:'Enregistrer la fiche'}).click();
  const saved=page.getByRole('dialog',{name:title,exact:true});
  await saved.getByText(instruction,{exact:true}).waitFor();
  await saved.getByRole('button',{name:title,exact:true}).click();
  const savedSource=page.getByRole('dialog',{name:title,exact:true});
  await savedSource.getByText(instruction,{exact:true}).waitFor();
  await savedSource.getByRole('button',{name:'Fermer',exact:true}).click();
  await saved.getByRole('button',{name:'Fermer',exact:true}).click();
  await page.locator('.dossier-consigne-section').filter({has:page.getByRole('heading',{name:/^À relire/})})
    .getByRole('button',{name:new RegExp(title)}).waitFor();
  await page.getByRole('tab',{name:'Checklist de reprise'}).click();
  assert.equal(await page.getByText(action,{exact:true}).count(),width>900?1:0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  if(width>900){
    let sends=0;
    await page.route(/\/api\/public\/demo-transcribe(?:\?|$)/,async route=>{
      const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'};
      if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
      const payload=route.request().postDataJSON();
      const audio=Buffer.from(payload.audio,'base64');
      assert.equal(payload.audioConsent,true);
      assert.equal(audio.toString('ascii',0,4),'RIFF');
      assert.equal(audio.readUInt32LE(24),16000);
      sends++;
      return route.fulfill({status:200,headers,json:{engine:'ai',transcript:'Vérifiez les pièces dans la GED vendredi.'}});
    });
    await page.goto(root+'/demo/?dictee=1',{waitUntil:'domcontentloaded'});
    const note=page.getByRole('dialog',{name:'Ajouter une consigne'});
    const voice=note.getByRole('region',{name:'Dictée vocale'});
    await voice.getByLabel('Fichier audio à transcrire').setInputFiles('public/examples/dictee-camille.mp3');
    await voice.getByLabel('Réécouter l’extrait enregistré').waitFor();
    assert.equal(sends,0);
    await voice.getByRole('checkbox').check();
    await voice.getByRole('button',{name:'Transcrire l’extrait'}).click();
    await voice.getByRole('textbox',{name:'Relire la transcription'}).waitFor();
    await voice.getByRole('button',{name:'Ajouter au texte'}).click();
    assert.equal(sends,1);
    assert.equal(await note.getByRole('textbox',{name:/Consigne à transmettre/}).inputValue(),'Vérifiez les pièces dans la GED vendredi.');
  }
  assert.deepEqual(errors,[]);
  await context.close();
  console.log(width+' px • recherche, annotations, fiche enrichie et capture de consigne');
}

try{
  await Promise.all([verify(1440,1000),verify(390,844)]);
}finally{
  await browser.close();
  await server.close();
}
