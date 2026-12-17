import test from 'node:test';
import assert from 'node:assert/strict';
import {registerAiRoutes} from '../server/ai-routes.mjs';
import {registerPublicAi} from '../server/public-ai.mjs';
import {vatDraftExamples} from '../shared/vat-draft-examples.mjs';
import {AI_MODEL} from '../server/grounded-ai.mjs';
import {vatCardExcerpt,vatDeadlineProposal,vatMissingDetails,vatSourceCard,vatStatus} from '../src/workbench-model.ts';

function demoAudioWav(){
 const wav=Buffer.alloc(3244);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);
 wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
 return wav;
}

test('la préparation TVA signale les informations manquantes et les fiches non valides',()=>{
 const plan={client:'atelier',ownerId:'',nextAction:'Relancer Julie',vat:{period:'Novembre',deadline:null,lastCheck:'',cardId:'proof',completed:false}};
 const proof={id:'proof',client:'atelier',status:'published',invalidated:false};
 assert.equal(vatSourceCard(plan,[{...proof,client:'autre'},{...proof,invalidated:true}]),undefined);
 assert.deepEqual(vatMissingDetails(plan),['Échéance confirmée','Responsable','Dernier contrôle','Fiche validée à consulter']);
 assert.equal(vatSourceCard(plan,[proof]),proof);
 assert.deepEqual(vatMissingDetails({...plan,vat:{...plan.vat,completed:true}}),[]);
});

test('TVA prioritaire selon l’échéance et les informations reprises',()=>{
 const base={ownerId:'a',nextAction:'Relancer Julie',vat:{period:'Novembre',deadline:'2026-11-23',lastCheck:'Collecte vérifiée',missingDocuments:'',completed:false}};
 assert.equal(vatStatus(base,'2026-11-19').rank,1);
 assert.equal(vatStatus(base,'2026-11-24').rank,0);
 assert.equal(vatStatus({...base,vat:{...base.vat,deadline:null}},'2026-11-19').rank,2);
 assert.equal(vatStatus({...base,vat:{...base.vat,completed:true}},'2026-11-24'),null);
 assert.equal(vatStatus(undefined,'2026-11-19'),null);
 assert.equal(vatStatus(base,'2026-10-01'),null);
});

test('une date proposée est explicite, unique, valide et reliée au passage exact',()=>{
 const quote='Échéance TVA : 24/11/2026';
 assert.deepEqual(vatDeadlineProposal({content:quote+'.'}),{date:'2026-11-24',quote});
 assert.equal(vatDeadlineProposal({content:'Échéance TVA : 31/02/2026.'}),null);
 assert.equal(vatDeadlineProposal({content:quote+'. '+quote+'.'}),null);
 assert.equal(vatDeadlineProposal({content:'Entretien du 24/11/2026.'}),null);
 assert.equal(vatCardExcerpt('Ouverture du dossier. Relancer Julie pour les justificatifs.', ['Relancer Julie']), 'Relancer Julie pour les justificatifs.');
});

test('les brouillons publics utilisent uniquement les textes fictifs prédéfinis',async()=>{
 const handlers=new Map(),calls=[],limits=[];
 registerPublicAi({post:(route,handler)=>handlers.set(route,handler),get:()=>{}},{
  available:()=>true,limited:async key=>limits.push(key),
  vatDraftModel:async example=>{calls.push(example);return {text:example.example,engine:'ai'}},
 });
 const draft=body=>handlers.get('/api/public/demo-vat-draft')({body,headers:{},socket:{}},{json:value=>value});
 await assert.rejects(draft({kind:'relance',client:'Autre dossier'}),{status:400});
 await assert.rejects(draft({kind:'__proto__'}),{status:400});
 assert.deepEqual(calls,[]);
 await draft({kind:'relance'});
 await draft({kind:'fiche'});
 await draft({kind:'plan'});
 assert.deepEqual(calls,[vatDraftExamples.relance,vatDraftExamples.fiche,vatDraftExamples.plan]);
 assert.equal(limits.length,12);
});

test('la dictée publique exige la confirmation et valide l’extrait avant de réserver le quota',async()=>{
 const handlers=new Map(),calls=[],limits=[];
 const wav=demoAudioWav();
 const audio=wav.toString('base64');
 let transcript='Relancer Julie vendredi avant 16 h.';
 registerPublicAi({post:(route,handler)=>handlers.set(route,handler),get:()=>{}},{
  available:()=>true,limited:async key=>limits.push(key),
  dossierModel:async input=>{calls.push(input);return {output:{transcript}}},
 });
 async function dictate(body){
  let result;
  await handlers.get('/api/public/demo-transcribe')({body,headers:{},socket:{}},{json:value=>{result=value}});
  return result;
 }
 await assert.rejects(dictate({audio}),{status:400});
 await assert.rejects(dictate({audio:'YWJj',audioConsent:true}),{status:400});
 await assert.rejects(dictate({audio,audioConsent:true,client:'atelier'}),{status:400});
 assert.equal(limits.length,0);
 assert.equal(calls.length,0);
 assert.deepEqual(await dictate({audio,audioConsent:true}),{transcript,engine:'ai'});
 assert.deepEqual(calls,[{purpose:'transcribe',items:[],audio:wav}]);
 assert.equal(limits.length,4);
 transcript=' ';
 await assert.rejects(dictate({audio,audioConsent:true}),{status:422});
});

test('la recherche vocale reste disponible quand le quota des autres outils publics est atteint',async()=>{
 const handlers=new Map(),counts=new Map([['public-ai-ip:fixture',10]]),calls=[];
 registerPublicAi({post:(route,handler)=>handlers.set(route,handler),get:()=>{}},{
  available:()=>true,
  limited:async(key,max,_seconds,message)=>{
   const count=counts.get(key)||0;
   if(count>=max)throw Object.assign(new Error(message),{status:429});
   counts.set(key,count+1);
  },
  dossierModel:async({purpose})=>{
   calls.push(purpose);
   return {output:purpose==='transcribe'
    ?{transcript:'Où trouver les justificatifs en attente ?'}
    :{status:'insufficient',passages:[]}};
  },
 });
 const wav=demoAudioWav();
 async function request(route,body){
  let result;
  await handlers.get('/api/public/'+route)({body,headers:{'x-tacivora-client-ip':'fixture'},socket:{}},{json:value=>{result=value}});
  return result;
 }
 await assert.rejects(request('assistant',{question:'Comment fonctionne Tacivora ?'}),{status:429});
 const audio={audio:wav.toString('base64'),audioConsent:true};
 for(let index=0;index<10;index++){
  const {transcript:question}=await request('demo-transcribe',audio);
  await request('demo-answer',{client:'client-atelier',persona:'user-lea',question});
 }
 const month=[...counts.keys()].find(key=>key.startsWith('public-ai-month:'));
 assert.equal(counts.get(month),20);
 assert.equal(calls.length,20);
 await assert.rejects(request('demo-transcribe',audio),{status:429,message:/quotidienne de dictées/});
 counts.delete('public-ai-voice-ip:fixture');
 counts.set(month,240);
 await assert.rejects(request('demo-transcribe',audio),{status:429,message:/mensuelle/});
 assert.equal(calls.length,20);
});

test('le modèle sélectionné est appliqué aux demandes écrites fictives uniquement',async()=>{
 const env=process.env.TACIVORA_AI_ENABLED;
 const routes=new Map(),records=new Map(),tenant='fixture';
 const user={id:'admin',tenant,role:'admin'};
 const db={query:async()=>({rows:[]})};
 const store={
  list:async kind=>[...records.values()].filter(row=>row.kind===kind),
  get:async(id,kind)=>records.get(id)?.kind===kind?records.get(id):null,
  put:async(kind,tenant,client,payload)=>{const row={...payload,kind,tenant,client,id:kind+'-'+records.size,version:1,created:new Date().toISOString()};records.set(row.id,row);return row},
  update:async(row,version,payload)=>{const next={...row,...payload,version:version+1};records.set(row.id,next);return next},
  audit:async()=>{},
 };
 const models=[];
 registerAiRoutes({get:()=>{},put:()=>{},patch:(path,fn)=>routes.set(path,fn),post:(path,fn)=>routes.set(path,fn)},
  {tenantWork:(_id,callback)=>callback(db,store,user),model:async({modelId})=>{models.push(modelId);return {output:{status:'insufficient',passages:[]},usage:{},generationId:null}}});
 const settings=(body)=>routes.get('/api/ai/settings')({accountId:user.id,body},{json:value=>value});
 async function answer(id){
  let result;
  await routes.get('/api/clients/:id/questions')({accountId:user.id,params:{id},body:{engine:'ai',question:'Quelle information faut-il vérifier ?'}},{json:value=>{result=value}},()=>{throw new Error('Unexpected fallback')});
  return result;
 }
 const base=await store.put('clients',tenant,null,{dataScope:'fictional'});
 const legacy=await store.put('clients',tenant,null,{});
 await store.put('cards',tenant,base.id,{status:'published',title:'TVA',content:'Un contrôle a été consigné sur le dossier.',sourceIds:[]});
 try{
  process.env.TACIVORA_AI_ENABLED='false';
  const inactive=await settings({enabled:false,model:'google/gemini-2.5-flash'});
  assert.equal(inactive.enabled,false);
  assert.equal(inactive.model,'google/gemini-2.5-flash');
  await assert.rejects(settings({enabled:false,model:'unknown/model'}),{status:400});
  process.env.TACIVORA_AI_ENABLED='true';
  await settings({enabled:true,fictionalOnly:true,processorAcknowledged:true});
  assert.equal((await answer(base.id)).model,'google/gemini-2.5-flash');
  await assert.rejects(answer(legacy.id),{status:403});
  await settings({enabled:true,model:AI_MODEL,fictionalOnly:true,processorAcknowledged:true});
  assert.equal((await answer(base.id)).model,AI_MODEL);
  assert.deepEqual(models,['google/gemini-2.5-flash',AI_MODEL]);
 }finally{if(env===undefined)delete process.env.TACIVORA_AI_ENABLED;else process.env.TACIVORA_AI_ENABLED=env}
});
