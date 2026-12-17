import test from 'node:test';
import assert from 'node:assert/strict';
import {registerAiRoutes} from '../server/ai-routes.mjs';
import {rankResumptionBrief,resumptionBriefFacts} from '../server/resumption-brief.mjs';
import {REAL_FEATURES_HASH} from '../server/feature-access.mjs';

const tenant='qa-tenant',client='qa-dossier',campaignId='qa-campaign',planId='qa-plan';
const raw='Never transmit this dossier name, https://private.invalid/a, Jean, 17.50 EUR';
const createFixtures=()=>{
 const common={tenant,client,campaignId,version:4};
 const tables={
  clients:[{id:client,tenant,dataScope:'fictional',name:raw}],
  campaigns:[{id:campaignId,tenant,clientIds:[client],status:'revue'}],
  'handover-plans':[{...common,id:planId,blocker:raw,nextAction:raw,due:'2026-12-17',
   vat:{deadline:'2026-12-18',missingDocuments:raw,documentStatus:'expected',completed:false}}],
  tasks:[{...common,id:'qa-task',done:false,title:raw,due:'2026-12-17'},
    {...common,id:'qa-done',done:true,title:raw},
    {...common,id:'qa-other-cabinet',tenant:'other-tenant',done:false,title:raw},
    {...common,id:'qa-other-client',client:'other-client',done:false,title:raw},
    {...common,id:'qa-old-period',campaignId:'other-campaign',done:false,title:raw},
    {...common,id:'qa-dossier-wide',campaignId:undefined,done:false,title:raw},
    {...common,id:'qa-other-plan-task',done:false,title:raw,vatFollowUp:{planId:'other-plan'}},
    {...common,id:'qa-linked',done:true,title:raw,vatFollowUp:{planId,coverId:'qa-cover',entryId:'qa-tracked'}}],
  'vat-covers':[{...common,id:'qa-cover',planId,entries:[{id:'qa-entry',done:false,text:raw},{id:'qa-tracked',done:false,text:raw},{id:'qa-closed',done:true,text:raw}]},
    {...common,id:'qa-other-plan-journal',planId:'other-plan',entries:[{id:'qa-other-entry',done:false,text:raw}]}],
  'ai-settings':[{enabled:true,processor:'cloudflare-google'}],
  cards:[{id:'qa-card',tenant,client,title:raw,content:raw,version:4,status:'published'}],
  sources:[{id:'qa-source',tenant,client,name:raw,text:raw,version:7,status:'ready'}],
 };
 return tables;
};

test('fact construction uses only the exact active scope and does not duplicate linked journal tasks',async()=>{
 const tables=createFixtures();
 const store={list:async kind=>tables[kind],get:async(id,kind)=>tables[kind]?.find(row=>row.id===id)};
 const facts=await resumptionBriefFacts(store,{tenant},{client,campaignId,planId,today:'2026-12-17'});
 assert.deepEqual(facts.map(f=>f.ref.kind),['blocker','task','next-action','deadline','missing-documents','journal']);
 assert.equal(facts.find(f=>f.ref.kind==='journal').ref.entryId,'qa-entry');
 assert.equal(facts[0].urgency,'today');
 assert.equal(facts.at(-1).urgency,'within-week');
 assert.ok(!JSON.stringify(facts).includes(raw));
 tables['handover-plans'].push({...tables['handover-plans'][0],id:'qa-duplicate'});
 assert.ok(!(await resumptionBriefFacts(store,{tenant},{client,campaignId,planId,today:'2026-12-17'})).some(f=>f.ref.kind==='task'));
 tables.campaigns[0].status='clôturée';
 assert.deepEqual(await resumptionBriefFacts(store,{tenant},{client,campaignId,planId,today:'2026-12-17'}),[]);
});

test('ranking rejects invented fields, duplicate, noninteger, incomplete and out-of-scope indices',async()=>{
 const facts=Array.from({length:6},(_,i)=>({ref:{kind:'task',id:'qa-task'+i,version:4},urgency:'today'}));
 for(const output of [{order:[0,1,2,3,7]},{order:[0,1,2,3,3]},{order:[0,1,2,3,'4']},{order:[0,1,2]},
   {order:[0,1,2,3,4],text:'invented'}, {order:[0,1,2,3,4,5]}]){
  await assert.rejects(rankResumptionBrief({facts,modelId:'fixture'},async()=>({output})),{status:502});
 }
});

test('registered endpoint: consent, model/real-data gates, one quota reservation, minimized transport and permission recheck',async t=>{
 const env={
  TACIVORA_RESUMPTION_AI_ENABLED:'true',TACIVORA_AI_ENABLED:'true',TACIVORA_HOSTING_PROVIDER:'supabase',
  TACIVORA_WORKERS_AI_URL:'https://tacivora-ai.fake-test.workers.dev/inference',TACIVORA_GEMINI_RELAY_KEY:'fictional-key',
 };
 const previous=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]));
 Object.assign(process.env,env);
 t.after(()=>{for(const [key,value] of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value});
 const tables=createFixtures(), writes=[], transport=[], routes={};
 let user={id:'qa-user',tenant,role:'reader',access:[client]},accepted=true,doingModel=()=>{};
 const db={query:async(sql,params)=>{
  if(sql.startsWith('insert into'))writes.push({sql,params});
  else assert.match(sql,/^select /i);
  return {rows:[]};
 }};
 const store={
  list:async(kind,requestedTenant)=>{assert.equal(requestedTenant,tenant);return tables[kind]??[]},
  get:async(id,kind,requestedTenant)=>{assert.equal(requestedTenant,tenant);return tables[kind]?.find(row=>row.id===id)},
  put:async()=>assert.fail('Attempted to write a dossier record'),
  update:async()=>assert.fail('Attempted to update a dossier record'),
  remove:async()=>assert.fail('Attempted to delete a dossier record'),
  audit:async()=>assert.fail('Attempted to persist an audit event'),
 };
 const app={
  post:(path,fn)=>routes[path]=fn,get:()=>{},put:()=>{},patch:()=>{},
 };
 registerAiRoutes(app,{tenantWork:async(_id,fn)=>fn(db,store,user),budgetNamespace:'fictional',
  realCabinetAllowed:async()=>accepted});
 t.mock.method(globalThis,'fetch',async(url,{method,body})=>{
  assert.equal(url,env.TACIVORA_WORKERS_AI_URL);assert.equal(method,'POST');
  const sent=JSON.parse(body);
  const prompt=JSON.parse(sent.prompt);
  transport.push(prompt);
  assert.deepEqual(Object.keys(prompt).sort(),['count','facts']);
  for(const entry of prompt.facts)assert.deepEqual(Object.keys(entry).sort(),['index','kind','urgency']);
  assert.ok(!JSON.stringify(sent).includes('qa-'));
  assert.ok(!JSON.stringify(sent).includes(raw));
  assert.ok(!JSON.stringify(sent).includes('private.invalid'));
  await doingModel();
  const ranked=[...prompt.facts].sort((a,b)=>Number(b.kind==='journal')-Number(a.kind==='journal')||
   Number(b.kind==='task')-Number(a.kind==='task')).slice(0,prompt.count).map(f=>f.index);
  return {ok:true,json:async()=>({output:{order:ranked}})};
 });
 const route=routes['/api/clients/:id/resumption-brief'];
 const req={accountId:user.id,params:{id:client},body:{campaignId,planId,processingConsent:true,question:raw,documents:[raw]}};
 const call=(patch={})=>route({...req,body:{...req.body,...patch}},{json:json=>json});
 user.access=[];
 await assert.rejects(call(),{status:404});
 user.access=[client];
 await assert.rejects(call({campaignId:'other-campaign'}),{status:404});
 await assert.rejects(call({processingConsent:false}),{status:400});
 process.env.TACIVORA_RESUMPTION_AI_ENABLED='false';
 await assert.rejects(call(),{status:503});
 process.env.TACIVORA_RESUMPTION_AI_ENABLED='true';
 tables['ai-settings'][0].enabled=false;
 await assert.rejects(call(),{status:503});
 tables['ai-settings'][0].enabled=true;
 tables.clients[0].dataScope='real';
 await assert.rejects(call(),{status:403});
 assert.equal(transport.length,0);assert.equal(writes.length,0);
 tables['data-agreement']=[{id:'data-agreement:'+tenant,receiptId:'fixture-receipt'}];
 tables['real-feature-consents']=[{id:'real-features:'+tenant,enabled:true,policyHash:REAL_FEATURES_HASH,
   agreementReceiptId:'fixture-receipt',processor:'cloudflare-google'}];
 const result=await call();
 assert.equal(result.engine,'ai');assert.equal(result.order.length,5);
 assert.equal(transport.length,1);assert.equal(writes.length,3);
 assert.ok(writes.every(row=>row.sql.startsWith('insert into tacivora_private.rate_limits')));
 assert.deepEqual(new Set(result.order.map(row=>row.id)),new Set(['qa-plan','qa-task','qa-cover']));
 assert.ok(!JSON.stringify(result).includes(raw));
 // Consent is rechecked as well as actor/dossier access and record versions.
 doingModel=()=>{accepted=false};
 await assert.rejects(call(),{status:403});
 accepted=true;
 doingModel=()=>{user.access=[]};
 await assert.rejects(call(),{status:404});
 user.access=[client];
 doingModel=()=>{tables['handover-plans'][0].version++};
 await assert.rejects(call(),{status:409});
 doingModel=()=>{};
 tables['handover-plans'][0].vat.completed=true;
 tables.tasks=[];tables['vat-covers']=[];
 assert.deepEqual(await call(),{engine:'none',order:[]});
 assert.equal(transport.length,4);assert.equal(writes.length,12);
});

