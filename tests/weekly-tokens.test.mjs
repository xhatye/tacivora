import test from 'node:test';
import assert from 'node:assert/strict';
import {accountBudget,accountUsage,reserveTokens,weeklyTokens,tokenHold} from '../server/weekly-tokens.mjs';
import {catalogFor,modelAccess,paidPlan,providerAdapter,registerModelConsent,selectChatModel} from '../server/chat-models.mjs';

const id='gpt-5.6-terra',privateId='Qwen/Qwen3.5-35B-A3B';
const user={id:'a',tenant:'t',role:'admin'};
const bill={status:'active',mode:process.env.STRIPE_MODE??'test',paidAccess:true,plan:'essentiel'};
const provider={version:'v1',policyUrl:'https://example.invalid/terms',plans:{essentiel:{[id]:true,'claude-opus-5-5':true,[privateId]:true}}};
const env={STRIPE_MODE:bill.mode,TACIVORA_CHAT_MODELS:JSON.stringify({OpenAI:provider,Anthropic:provider,Private:{...provider,verifiedRegion:'EU',endpoint:'https://eu.example.invalid/chat'}}),TACIVORA_OPENAI_API_KEY:'fake',TACIVORA_ANTHROPIC_API_KEY:'fake',TACIVORA_PRIVATE_API_KEY:'fake'};
const request={modelId:id,prompt:'Quel document ?',system:'Consigne',schema:{},maxOutputTokens:1000};
function fixture(){
 const counts=new Map();
 const db={async query(sql,[key,n,reset,limit]){
  const count=counts.get(key)??0;
  if(sql.startsWith('insert')){
   assert.match(sql,/on conflict.*update/);assert.match(sql,/budget.count\+excluded.count <=/);
   if(count+n>limit)return {rows:[]};
   counts.set(key,count+n);
  }else if(sql.startsWith('update'))counts.set(key,count+n);
  else assert.match(sql,/select count/);
  return {rows:[{count:counts.get(key)??0}]};
 }};
 const values={billing:{...bill},'data-agreement':{receiptId:'agreement'},'real-feature-consents':{enabled:true,agreementReceiptId:'agreement',version:1,policyHash:'test'}};
 const store={get:async(_,kind)=>values[kind],put:async(kind,_t,_c,row)=>{values[kind]={...row,version:1}},audit:async()=>{},
  update:async(old,version,row)=>{values['model-consents']={...row,version:version+1}}};
 const tenantWork=async(_,fn)=>fn(db,store,user);
 return {counts,db,store,tenantWork,values};
}
test('Only active, isolated subscriptions get weekly budgets',async()=>{
 const {store,values}=fixture();
 for(const [plan,n] of Object.entries({essentiel:750000,equipe:1500000,groupe:1500000})){
  values.billing={...bill,plan};assert.equal(weeklyTokens[await paidPlan(store,'t')],n);
 }
 for(const changed of [{plan:'pack'},{mode:'other'},{status:'trialing'},{riskReview:true},{paidAccess:false},{multipleSubscriptions:true}]){
  values.billing={...bill,...changed};assert.equal(await paidPlan(store,'t'),null);
 }
 assert.deepEqual(catalogFor('essentiel',{}),[]);
 assert.deepEqual(catalogFor('pack',env),[]);
});
test('One weekly budget, isolated per tenant and week, atomic reject',async()=>{
 const {db,store}=fixture();
 const t=new Date('2026-12-20T23:59:59Z');
 await reserveTokens(db,'t','production',750000,749990,t);
 await assert.rejects(reserveTokens(db,'t','production',750000,11,t),{status:429});
 const report=await accountUsage(db,store,user,undefined,t);
 assert.equal(report.unit,'tokens');assert.equal(report.windows.length,1);assert.equal(report.windows[0].remaining,10);
 assert.equal(report.windows[0].resetAt,'2026-12-21T00:00:00.000Z');
 for(const [tenant,date] of [['u',t],['t',new Date(t.getTime()+1000)]]){
  assert.equal((await accountUsage(db,store,{tenant},undefined,date)).windows[0].used,0);
 }
});
test('Per-step reserve, refund on metered output, no provider call after revocation',async()=>{
 const {db,store,tenantWork,values}=fixture();
 const state={realDataEnabled:true,cabinetEnabled:true,model:'base',chatModels:[{id,enabled:true}]};
 let calls=0;
 const budget=accountBudget({tenantWork,legacy:assert.fail,access:async()=>state,base:assert.fail,adapter:model=>{
  assert.equal(model,id);return async()=>{calls++;return {output:{},usage:{inputTokens:123,outputTokens:20}}};
 }});
 const run=await budget(db,'t',store,'a',id);
 await run(request);await run(request);
 assert.equal((await accountUsage(db,store,user)).windows[0].used,286);
 state.chatModels[0].enabled=false;
 await assert.rejects(run(request),{status:403});
 values.billing.paidAccess=false;
 await assert.rejects(run(request),{status:409});
 assert.equal(calls,2);
});
test('Failure retains bounded reservation, never falls back to another provider',async()=>{
 const {db,store,tenantWork}=fixture();
 const budget=accountBudget({tenantWork,legacy:assert.fail,access:async()=>({model:'base'}),base:async()=>{throw Error('timeout')}});
 const run=await budget(db,'t',store,'a','base');
 await assert.rejects(run({...request,modelId:'base'}),/timeout/);
 assert.equal((await accountUsage(db,store,user)).windows[0].used,tokenHold(request,false));
});
test('Opt-in bound to policy, role, revision and region, no secrets exposed',async()=>{
 const {store,tenantWork,values}=fixture();
 const state=async()=>({realDataEnabled:true,cabinetEnabled:true,model:'base',chatModels:await modelAccess(store,user,env)});
 let save;
 registerModelConsent({patch:(_,handler)=>{save=body=>handler({accountId:'a',body},{json:x=>x})}},tenantWork,state);
 const models=(await state()).chatModels;
 assert.equal(models.length,3);assert.ok(!JSON.stringify(models).includes('fake'));
 assert.throws(()=>selectChatModel({model:'base'},id),{status:403});
 const change={changes:models.map(m=>({modelId:m.id,binding:m.binding,enabled:true})),revision:0,euOnly:false,accepted:true};
 await assert.rejects(save({...change,accepted:false}),{status:403});
 await save(change);
 assert.equal(selectChatModel(await state(),id),id);
 await assert.rejects(save(change),{status:409});
 await save({changes:[],euOnly:true,revision:1});
 const awaitState=await state();
 assert.throws(()=>selectChatModel(awaitState,id),{status:403});
 assert.equal(selectChatModel(await state(),privateId),privateId);
 values['data-agreement'].receiptId='revised';
 assert.deepEqual((await state()).chatModels,[]);
});
test('OpenAI, Claude and private HTTP adapters request only selected model and normalize tokens',async()=>{
 for(const model of [id,'claude-opus-5-5',privateId]){
  const generate=providerAdapter(model,env,async(_url,options)=>{
   assert.equal(JSON.parse(options.body).model,model);assert.equal(options.redirect,'error');
   return Response.json(model==='claude-opus-5-5'?{content:[{type:'text',text:'{}'}],usage:{input_tokens:100,cache_read_input_tokens:10,output_tokens:15}}
    :{choices:[{message:{content:'{}'}}],usage:{prompt_tokens:110,completion_tokens:15}});
  });
  assert.deepEqual((await generate(request)).usage,{inputTokens:110,outputTokens:15});
 }
});
