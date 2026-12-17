import test from 'node:test';
import assert from 'node:assert/strict';
import {registerAiRoutes} from '../server/ai-routes.mjs';
import {registerHandoverRoutes} from '../server/handover-routes.mjs';

const tenant='qa-tenant',client='qa-dossier',id='qa-note';
const user={id:'qa-manager',tenant,role:'manager',active:true,access:[client]};
const text='Confirmer le rapprochement des pièces.\n\nAUTRE PASSAGE NON SÉLECTIONNÉ';
const note={id,tenant,client,version:3,status:'published',handoverIntakeHash:'original',content:text,sourceIds:[]};
const req={accountId:user.id,params:{id:client},body:{noteId:id,version:3,selections:[{start:0,end:38}],processingConsent:true}};
const response={json:x=>x};
const handlers=new Map();
const app=new Proxy({}, {get:(_,method)=>(route,fn)=>handlers.set(method+':'+route,fn)});
test('signed proposal sends only selected approved text and discards results after revocation',async()=>{
 const was=process.env.TACIVORA_AI_ENABLED;process.env.TACIVORA_AI_ENABLED='true';
 let available=note, calls=0, modelContext, revoke=false, recordWrites=0, quotaWrites=0;
 const store={get:async(key,kind)=>kind==='clients'&&key===client?{id:client,tenant,dataScope:'fictional'}:kind==='cards'&&key===id?available:null,
  list:async kind=>kind==='ai-settings'?[{enabled:true}]:[],
  put:async()=>{recordWrites++;throw Error('Proposal unexpectedly persisted an app record');}};
 const db={query:async sql=>{if(sql.startsWith('insert'))quotaWrites++;return {rows:[]};}};
 registerAiRoutes(app,{tenantWork:(_id,fn)=>fn(db,store,user),agentModel:async ctx=>{
  calls++;modelContext=ctx;if(revoke)available={...note,version:4};
  return {summary:'Une tâche',tasks:[{title:'Vérifier le rapprochement',evidence:{id,version:3,kind:'card',quote:ctx.items[0].text}}]};
 }});
 const route=handlers.get('post:/api/clients/:id/conversation-handover-proposal');
 try{
  await assert.rejects(route({...req,body:{...req.body,processingConsent:false}},response),{status:400});assert.equal(calls,0);
  let output;await route(req,{json:value=>{output=value;}});assert.equal(output.tasks.length,1);
  assert.equal(modelContext.items.length,1);assert.equal(modelContext.items[0].text,text.slice(0,38).trim());
  assert.ok(!JSON.stringify(modelContext).includes('NON SÉLECTIONNÉ'));assert.equal(recordWrites,0);assert.ok(quotaWrites>0);
  revoke=true;
  await assert.rejects(route(req,response),{status:409});assert.equal(recordWrites,0);
 }finally{if(was===undefined)delete process.env.TACIVORA_AI_ENABLED;else process.env.TACIVORA_AI_ENABLED=was;}
});
test('confirmed task creation keeps only a versioned note link, never its raw evidence quote',async()=>{
 const tasks=[],ownerId='qa-user',campaignId='qa-campaign';
 const rows={
  [id]:note,[client]:{id:client,tenant,dataScope:'fictional'},
  [campaignId]:{id:campaignId,tenant,clientIds:[client],status:'revue'}
 };
 let version=3;
 const store={get:async key=>key===id?{...rows[key],version}:rows[key]??null,list:async kind=>kind==='tasks'?tasks:[],
  member:async member=>member===ownerId?{id:ownerId,name:'Fictif',tenant,access:[client],active:true,role:'contributor'}:null,
  put:async(kind,t,c,data)=>{assert.equal(kind,'tasks');const row={id:'created-'+tasks.length,tenant:t,client:c,...data};tasks.push(row);return row;},audit:async()=>{}};
 registerHandoverRoutes(app,{work:(_req,fn)=>fn(store,user),realPortfolioAllowed:()=>true});
 const route=handlers.get('post:/api/clients/:id/conversation-handover-apply');
 const body={noteId:id,version:3,campaignId,ownerId,confirmed:true,requestId:'42124a6f-acbf-3893-d38c-202459b21c98',
  tasks:[{title:'Vérifier le rapprochement',evidence:{id,version:3,kind:'card',quote:text.slice(0,38).trim()}}]};
 await assert.rejects(route({...req,body:{...body,confirmed:false}},response),{status:400});assert.equal(tasks.length,0);
 await route({...req,body},response);await route({...req,body},response);
 assert.equal(tasks.length,1);assert.deepEqual(tasks[0].handoverNoteRef,{id,version:3});
 assert.equal(tasks[0].evidence,undefined);assert.equal(tasks[0].due,undefined);
 version=4;await assert.rejects(route({...req,body},response),{status:409});assert.equal(tasks.length,1);
});
