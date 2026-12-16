import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogFor,modelAccess,registerModelConsent,selectChatModel,providerAdapter} from '../server/chat-models.mjs';
import {cabinetLimits} from '../server/ai-usage.mjs';
import {handoverPriorities} from '../server/ontology-model.mjs';

const luna='gpt-5.6-luna',opus='claude-opus-5-5',qwen='Qwen/Qwen3.5-35B-A3B';
const user={id:'a',tenant:'t1',role:'admin'};
const config={version:'v1',policyUrl:'https://example.org/policy',verifiedRegion:'EU',plans:{essentiel:{[luna]:100,[opus]:10,[qwen]:50},equipe:{[opus]:50},groupe:{[luna]:1000}}};
const env={STRIPE_MODE:'live',TACIVORA_OPENAI_API_KEY:'secret',TACIVORA_ANTHROPIC_API_KEY:'secret',TACIVORA_PRIVATE_API_KEY:'secret',TACIVORA_CHAT_MODELS:JSON.stringify({OpenAI:config,Anthropic:config,Private:{...config,endpoint:'https://private.example.org/chat'}}),TACIVORA_PAID_AI_LIMITS:JSON.stringify({essentiel:{daily:50,weekly:250,monthly:800}})};
function fixture(){
 const billing={mode:'live',paidAccess:true,plan:'essentiel',status:'active'};
 const table={'billing:t1':billing,'data-agreement:t1':{receiptId:'r'},'real-features:t1':{enabled:true,agreementReceiptId:'r',version:1,policyHash:'ok'}};
 const store={get:async id=>table[id],put:async(kind,tenant,client,data,id)=>table[id]={id,...data,version:1},update:async(old,version,data)=>table[old.id]={...old,...data,version:version+1},audit:async()=>{}};
 const state=async()=>({model:'gemma',cabinetEnabled:true,realDataEnabled:true,chatModels:await modelAccess(store,user,env)});
 let route;
 registerModelConsent({patch:(path,handler)=>route=handler},(role,work)=>work(null,store,{...user,role}),state);
 const change=(body,role='admin')=>route({body,accountId:role},{json:x=>x});
 return {state,store,billing,table,change};
}
test('paid catalog closes by default and exposes only configured models',async()=>{
 const {store,billing}=fixture();
 assert.deepEqual(catalogFor('demo',env),[]);
 assert.deepEqual(catalogFor('essentiel',{}),[]);
 assert.deepEqual(catalogFor('essentiel',{...env,TACIVORA_CHAT_MODELS:'oops'}),[]);
 assert.equal(catalogFor('equipe',env)[0].limit,50);
 assert.equal(catalogFor('groupe',env)[0].limit,1000);
 assert.equal(catalogFor('essentiel',{...env,TACIVORA_OPENAI_API_KEY:''}).length,2);
 assert.equal(catalogFor('essentiel',{...env,TACIVORA_CHAT_MODELS:env.TACIVORA_CHAT_MODELS.replace('https://private','http://private')}).length,2);
 assert.deepEqual(await cabinetLimits(store,'t1',env),{daily:50,weekly:250,monthly:800,prefix:'paid:t1:'});
 for(const props of [{riskReview:true},{mode:'test'},{paidAccess:false},{status:'canceled'},{plan:'pack'}]){
  const old={...billing};Object.assign(billing,props);
  assert.deepEqual(await modelAccess(store,user,env),[]);assert.equal((await cabinetLimits(store,'t1',env)).prefix,'');Object.assign(billing,old);
 }
 assert.deepEqual(await modelAccess(store,{...user,tenant:'t2'},env),[]);
});
test('admin consent, EU policy, stale settings, revocation and renewed agreements',async()=>{
 const {state,table,change}=fixture();
 const start=await state();
 assert.doesNotMatch(JSON.stringify(start),/secret|private.example.org\\\/chat/);
 assert.equal(selectChatModel(start),'gemma');
 assert.throws(()=>selectChatModel(start,luna),/autorisé/);
 const changes=start.chatModels.map(m=>({modelId:m.id,binding:m.binding,enabled:true}));
 const body={changes,accepted:true,revision:0,euOnly:false};
 await assert.rejects(change(body,'reader'),/rôle/);
 await assert.rejects(change({...body,accepted:false}),/requise/);
 await assert.rejects(change({...body,euOnly:true}),/requise/);
 await assert.rejects(change({...body,changes:[{...changes[0],binding:'stale'}]}),/renouveler/);
 await change(body);
 await assert.rejects(change(body),/changé/);
 assert.equal(selectChatModel(await state(),luna),luna);
 await change({changes:[],euOnly:true,revision:1});
 const scoped=await state();assert.equal(selectChatModel(scoped,qwen),qwen);
 assert.throws(()=>selectChatModel(scoped,opus),/autorisé/);
 assert.throws(()=>selectChatModel({...scoped,realDataEnabled:false},qwen),/autorisé/);
 await change({changes:[],euOnly:false,revision:2});
 assert.throws(()=>selectChatModel(scoped,'unknown'),/autorisé/);
 assert.throws(()=>selectChatModel({...scoped,chatModels:[]},luna),/autorisé/);
 const after=await state();assert.throws(()=>selectChatModel(after,opus),/autorisé/);
 await change({changes:[{...changes.find(c=>c.modelId===qwen),enabled:false}],euOnly:false,revision:3});
 assert.throws(()=>selectChatModel({...after,chatModels:[]},qwen),/autorisé/);
 assert.equal((await state()).chatModels.some(m=>m.enabled),false);
 await change({...body,revision:4});
 table['data-agreement:t1'].receiptId=table['real-features:t1'].agreementReceiptId='new';
 assert.equal((await state()).chatModels.some(m=>m.enabled),false);
});
test('all adapters use a single endpoint, JSON, no redirects and no fallback',async()=>{
 for(const id of [luna,opus,qwen]){
  let count=0;
  const invoke=providerAdapter(id,env,async(url,init)=>{
   count++;const body=JSON.parse(init.body);
   assert.equal(init.redirect,'error');assert.equal(body.model,id);
   assert.equal(new URL(url).hostname,id===luna?'api.openai.com':id===opus?'api.anthropic.com':'private.example.org');
   if(id===luna)assert.equal(body.store,false);
   if(count===2)return {ok:false};
   return {ok:true,json:async()=>id===opus?{content:[{type:'text',text:'{"answer":"ok"}'}]}:{choices:[{message:{content:'{"answer":"ok"}'}}]}};
  });
  const input={system:'sys',prompt:'hello',schema:{},maxOutputTokens:400};
  assert.equal((await invoke(input)).output.answer,'ok');
  await assert.rejects(invoke(input),/indisponible/);assert.equal(count,2);
 }
});
test('handover priorities link only open issues for visible dossiers',()=>{
 const objects=[{kind:'dossier',id:'a'},{kind:'handover',status:'collecte',id:'h',clientIds:['a','secret']},
 {kind:'plan',campaignId:'h',clientId:'a',id:'p',blocker:'Justificatifs',ownerId:'u'},
 {kind:'task',clientId:'a',id:'t',due:'2026-10-10'},{kind:'task',clientId:'a',id:'done',done:true},
 {kind:'point',clientId:'a',id:'q',status:'open'},{kind:'point',clientId:'secret',id:'x',status:'open'}];
 assert.deepEqual(handoverPriorities({objects},'2026-10-11'),[
 {clientId:'a',campaignId:'h',planId:'p',issues:['missingNextAction','blocked']},
 {clientId:'a',id:'t',issues:['unassigned','overdue']},{clientId:'a',id:'q',issues:['clarify']}]);
});
