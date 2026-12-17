import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {REAL_FEATURES_HASH,REAL_FEATURES_POLICY,realFeatureState,requireDossierFeatures,registerRealFeatures} from '../server/feature-access.mjs';
import {registerAiRoutes} from '../server/ai-routes.mjs';
import {registerConnections} from '../server/connections.mjs';
import {canUseDossierAi} from '../src/feature-access.ts';

function memory(){
 const rows=new Map();return {rows,async get(id,kind,tenant){const row=rows.get(id);return row?.kind===kind&&row.tenant===tenant?structuredClone(row):null},async list(kind,tenant){return [...rows.values()].filter(row=>row.kind===kind&&row.tenant===tenant).map(row=>structuredClone(row))},async put(kind,tenant,client,data,id=randomUUID()){const row={...data,id,tenant,client,kind,version:1,created:new Date().toISOString()};rows.set(id,row);return structuredClone(row)},async update(row,version,data){assert.equal(rows.get(row.id).version,version);const next={...row,...data,version:version+1};rows.set(row.id,next);return structuredClone(next)},async audit(){}};
}
const admin={id:'admin',name:'Fictif QA',tenant:'cabinet',role:'admin',access:['real']};
function wav(){const b=Buffer.alloc(3244);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);return b.toString('base64')}

test('real dossier tools require eligible cabinet, explicit current annex and role; revocation blocks in-flight results',async()=>{
 const vars=['TACIVORA_HOSTING_PROVIDER','TACIVORA_WORKERS_AI_URL','TACIVORA_GEMINI_RELAY_KEY','TACIVORA_AI_ENABLED'],previous=vars.map(key=>process.env[key]);
 Object.assign(process.env,{TACIVORA_HOSTING_PROVIDER:'supabase',TACIVORA_WORKERS_AI_URL:'https://tacivora-ai.example.workers.dev/inference',TACIVORA_GEMINI_RELAY_KEY:'test-only-relay',TACIVORA_AI_ENABLED:'true'});
 const store=memory(),routes=new Map(),app={get:(path,fn)=>routes.set('GET '+path,fn),put:(path,fn)=>routes.set('PUT '+path,fn),post:(path,fn)=>routes.set('POST '+path,fn),patch:(path,fn)=>routes.set('PATCH '+path,fn)};
 let eligible=false,actor=admin,modelCalls=0,revokeDuringModel=false,revokeDuringImport=false;
 const allowed=async()=>eligible,db={query:async()=>({rows:[]})},work=(_account,fn)=>fn(db,store,actor);
 const invoke=async(method,path,body={},params={id:'real',provider:'gmail'})=>{let sent;await routes.get(method+' '+path)({accountId:actor.id,body,params},{json:value=>{sent=value;return value}});return sent};
 registerRealFeatures(app,{tenantWork:work,realCabinetAllowed:allowed});
 const settingsBody={enabled:true,accepted:true,authorized:true,policyHash:REAL_FEATURES_HASH,policyVersion:REAL_FEATURES_POLICY.version};
 const setReal=()=>invoke('PATCH','/api/settings/real-features',settingsBody);
 try{
  await store.put('clients',admin.tenant,null,{dataScope:'real',name:'Dossier synthétique QA'},'real');
  await store.put('sources',admin.tenant,'real',{text:'Julie Démo transmet les justificatifs chaque vendredi pour ce dossier synthétique.',name:'Source QA',deleted:false,authorId:admin.id},'source');
  await store.put('data-agreement',admin.tenant,null,{receiptId:'agreement-current'},'data-agreement:'+admin.tenant);
  await assert.rejects(setReal(),{status:403});eligible=true;
  await assert.rejects(requireDossierFeatures(store,admin,{dataScope:'real'},allowed),{status:403});
  await assert.rejects(invoke('PATCH','/api/settings/real-features',{...settingsBody,policyHash:'old'}),{status:409});
  actor={...admin,role:'manager'};await assert.rejects(setReal(),{status:403});actor=admin;
  await setReal();assert.equal((await realFeatureState(store,admin,allowed)).enabled,true);
  assert.equal((await store.list('real-feature-receipts',admin.tenant)).length,1);
  registerAiRoutes(app,{tenantWork:work,realCabinetAllowed:allowed,contextModel:async()=>{modelCalls++;if(revokeDuringModel)await invoke('PATCH','/api/settings/real-features',{enabled:false});return {engine:'ai',answer:'Réponse synthétique',references:[]}},instructionModel:async()=>({title:'Consigne QA'}),model:async({purpose})=>{assert.equal(purpose,'transcribe');return {output:{transcript:'Vérifier les justificatifs du dossier synthétique.'},usage:{inputTokens:0,outputTokens:0}}}});
  const ask=()=>invoke('POST','/api/chat/context',{question:'Résume la consigne.',context:[{id:'source',kind:'source',version:1}]});
  assert.equal((await ask()).engine,'ai');assert.equal(modelCalls,1);
  assert.equal((await invoke('POST','/api/clients/:id/instruction-suggestion',{content:'Contrôler les justificatifs du dossier synthétique.',processingConsent:true})).title,'Consigne QA');
  const transcript=await invoke('POST','/api/clients/:id/transcribe',{engine:'ai',audioConsent:true,audio:wav()});assert.match(transcript.transcript,/synthétique/);
  const connections={status:()=>[],prepare:()=>({provider:'gmail'}),recheck:()=>{},read:async()=>{if(revokeDuringImport)await invoke('PATCH','/api/settings/real-features',{enabled:false});return [{name:'Import QA',content:'Une consigne synthétique importée depuis le fournisseur simulé.',type:'txt'}]}};
  registerConnections(app,{work:(_req,fn)=>fn(store,actor),realCabinetAllowed:allowed,connections,auth:{status:async()=>({authorized:false})}});
  const sync=()=>invoke('POST','/api/clients/:id/connections/:provider/sync');
  const imported=await sync();assert.equal(imported.documents[0].status,'imported');
  const source=await store.get(imported.documents[0].id,'sources',admin.tenant);assert.equal(source.fictionalOnly,false);
  revokeDuringImport=true;const before=(await store.list('sources',admin.tenant)).length;await assert.rejects(sync(),{status:403});assert.equal((await store.list('sources',admin.tenant)).length,before);revokeDuringImport=false;
  await setReal();revokeDuringModel=true;await assert.rejects(ask(),{status:403});revokeDuringModel=false;
  await setReal();eligible=false;await assert.rejects(ask(),{status:403});await assert.rejects(sync(),{status:403});eligible=true;
  await store.update(await store.get('data-agreement:'+admin.tenant,'data-agreement',admin.tenant),1,{receiptId:'replacement-agreement'});
  assert.equal((await realFeatureState(store,admin,allowed)).enabled,false);
  await requireDossierFeatures(store,admin,{dataScope:'fictional'},allowed);
  await assert.rejects(requireDossierFeatures(store,admin,{},allowed),{status:403});
 }finally{vars.forEach((key,index)=>{if(previous[index]===undefined)delete process.env[key];else process.env[key]=previous[index]})}
});

test('UI capability is identical for authorized real dossiers and fictional dossiers',()=>{
 const state={ai:{enabled:true,realDataEnabled:true}};
 assert.equal(canUseDossierAi(state,{dataScope:'real'}),true);assert.equal(canUseDossierAi(state,{dataScope:'fictional'}),true);
 assert.equal(canUseDossierAi({...state,ai:{...state.ai,realDataEnabled:false}},{dataScope:'real'}),false);
 assert.equal(canUseDossierAi({...state,ai:{...state.ai,enabled:false}},{dataScope:'real'}),false);
 assert.equal(canUseDossierAi(state,{}),false);
});


test('personal trial activation is explicit, actor scoped and cannot enable real dossier AI or bypass cabinet suspension',async()=>{
 const keys=['TACIVORA_HOSTING_PROVIDER','TACIVORA_WORKERS_AI_URL','TACIVORA_GEMINI_RELAY_KEY','TACIVORA_AI_ENABLED'],old=keys.map(key=>process.env[key]);
 Object.assign(process.env,{TACIVORA_HOSTING_PROVIDER:'supabase',TACIVORA_WORKERS_AI_URL:'https://tacivora-ai.example.workers.dev/inference',TACIVORA_GEMINI_RELAY_KEY:'test-only',TACIVORA_AI_ENABLED:'true'});
 const store=memory(),routes=new Map(),app={get:(path,fn)=>routes.set('GET '+path,fn),put:(path,fn)=>routes.set('PUT '+path,fn),post:(path,fn)=>routes.set('POST '+path,fn),patch:(path,fn)=>routes.set('PATCH '+path,fn)};
 let actor={...admin,id:'manager',role:'manager',access:['fictional','real']};
 const work=(_account,fn)=>fn({query:async()=>({rows:[]})},store,actor);
 const invoke=async(method,path,body={},id='fictional')=>{let result;await routes.get(method+' '+path)({accountId:actor.id,params:{id},body},{json:value=>{result=value}});return result};
 try{
  await store.put('clients',admin.tenant,null,{name:'Synthetic',dataScope:'fictional'},'fictional');
  await store.put('clients',admin.tenant,null,{name:'Synthetic real classification',dataScope:'real'},'real');
  registerAiRoutes(app,{tenantWork:work,realCabinetAllowed:()=>true});
  await assert.rejects(invoke('POST','/api/ai/trial',{}),{status:409});
  const state=await invoke('POST','/api/ai/trial',{processorAcknowledged:true});
  assert.equal(state.enabled,true);assert.equal(state.cabinetEnabled,false);assert.equal(state.realDataEnabled,false);
  assert.equal((await invoke('GET','/api/clients/:id/ai-access')).enabled,true);
  await assert.rejects(invoke('GET','/api/clients/:id/ai-access',{},'real'),{status:403});
  actor={...actor,id:'another-manager'};await assert.rejects(invoke('GET','/api/clients/:id/ai-access'),{status:503});
  actor={...actor,id:'reader',role:'reader'};await assert.rejects(invoke('POST','/api/ai/trial',{processorAcknowledged:true}),{status:403});
  actor=admin;await invoke('PATCH','/api/ai/settings',{enabled:false});
  actor={...admin,id:'manager',role:'manager',access:['fictional','real']};
  await assert.rejects(invoke('GET','/api/clients/:id/ai-access'),{status:503});
  await assert.rejects(invoke('POST','/api/ai/trial',{processorAcknowledged:true}),{status:403});
 }finally{keys.forEach((key,i)=>{if(old[i]===undefined)delete process.env[key];else process.env[key]=old[i]})}
});

