import test from 'node:test';
import assert from 'node:assert/strict';
import {answerWithContext,contextRefs} from '../server/context-chat.mjs';
import {registerPublicAi} from '../server/public-ai.mjs';
import {registerAiRoutes} from '../server/ai-routes.mjs';
import {demoReferenceDocuments} from '../src/demo-documents.ts';

const source=demoReferenceDocuments[0];
const ref={kind:'source',id:source.id,version:source.version};
const before='Julie transmet les pièces le vendredi via le portail du cabinet.';
const after='Julie transmet les pièces le mardi via le portail du cabinet.';

test('a contextual reply keeps exact references and only a verifiable edit',async()=>{
 const items=[{...ref,name:source.name,text:source.text}];
 const generate=async()=>({output:{answer:'Le portail reste le même.',passages:[{index:0,quote:before},{index:0,quote:'Pièce inventée pour le test.'}],before,after}});
 const result=await answerWithContext({items,question:'Modifie la date.',editable:true},generate);
 assert.deepEqual(result.references,[{...ref,quote:before}]);
 assert.deepEqual(result.revision,{id:source.id,version:source.version,before,after});
 assert.equal((await answerWithContext({items,question:'Modifie la date.',editable:false},generate)).revision,undefined);
 const repeated=[{...items[0],text:source.text+' '+before}];
 assert.equal((await answerWithContext({items:repeated,question:'Modifie la date.',editable:true},generate)).revision,undefined);
 assert.throws(()=>contextRefs([ref,ref]),{status:400});
});

test('demo context resolves only server-side fictional records in the persona’s scope',async()=>{
 const handlers=new Map();
 const calls=[];
 registerPublicAi({get:()=>{},post:(route,handler)=>handlers.set(route,handler)},{
  limited:async()=>{},available:()=>true,
  contextModel:async options=>{calls.push(options);return {engine:'ai'}},
 });
 const run=body=>handlers.get('/api/public/demo-context-chat')({body,headers:{},socket:{remoteAddress:'test'}},{json:value=>value});
 await run({persona:'user-lea',question:'Modifie ce passage',context:[{...ref,text:'Cela ne doit pas partir au modèle.'}],edit:true});
 assert.equal(calls[0].items[0].text,source.text);
 assert.equal(calls[0].editable,true);
 await assert.rejects(run({persona:'user-lea',question:'Question',context:[{...ref,version:2}]}),{status:409});
 await assert.rejects(run({persona:'absent',question:'Question',context:[ref]}),{status:409});
 assert.equal(calls.length,1);
});

test('cabinet context checks workspace scope and revision rights before returning model output',async()=>{
 const old=process.env.TACIVORA_AI_ENABLED;
 process.env.TACIVORA_AI_ENABLED='true';
 const tenant='cabinet';
 const user={id:'reviewer',role:'reader',tenant,access:['fictional','real']};
 const rows=new Map([
  ['fictional',{id:'fictional',tenant,dataScope:'fictional'}],
  ['real',{id:'real',tenant,dataScope:'real'}],
  ['source',{id:'source',tenant,client:'fictional',version:1,name:'Source fictive',text:source.text,authorId:'author'}],
  ['private-source',{id:'private-source',tenant,client:'real',version:1,name:'Source privée',text:'Cette source doit rester dans le cabinet.'}],
 ]);
 const routes=new Map();
 let published=false;
 let call;
 const store={
  get:async id=>rows.get(id),
  list:async kind=>kind==='ai-settings'?[{enabled:true}]:published?
   [{client:'fictional',status:'published',sourceIds:['source']}]:[],
 };
 const db={query:async()=>({rows:[]})};
 registerAiRoutes({get:()=>{},post:(path,handler)=>routes.set(path,handler),put:()=>{},patch:()=>{}},{
  tenantWork:(_account,work)=>work(db,store,user),
  contextModel:async options=>{call=options;return {engine:'ai',answer:'Réponse',references:[]}},
 });
 const ask=id=>routes.get('/api/chat/context')({accountId:user.id,body:{question:'Modifie ce document',
  context:[{id,kind:'source',version:1}],edit:true}},{json:value=>value});
 try{
  await assert.rejects(ask('private-source'),{status:403});
  await assert.rejects(ask('source'),{status:404});
  assert.equal(call,undefined);
  published=true;
  await ask('source');
  assert.equal(call.editable,false);
  assert.equal(call.items[0].text,source.text);
 }finally{
  if(old===undefined)delete process.env.TACIVORA_AI_ENABLED;
  else process.env.TACIVORA_AI_ENABLED=old;
 }
});

test('omitting plan and edit keeps manager and demo source questions read-only',async()=>{
 const originalEnabled=process.env.TACIVORA_AI_ENABLED;
 process.env.TACIVORA_AI_ENABLED='true';
 try{
  const actor={id:'manager-test',tenant:'cabinet-test',role:'manager',access:['dossier-test']};
  const signedSource={...source,tenant:actor.tenant,client:'dossier-test'};
  const dossier={id:'dossier-test',tenant:actor.tenant,dataScope:'fictional'};
  const stores={get:async id=>id===source.id?signedSource:id===dossier.id?dossier:undefined,
   list:async kind=>kind==='ai-settings'?[{enabled:true}]:[],
   put:async()=>assert.fail('Read-only context must not write workspace records')};
  const db={query:async()=>({rows:[]})};
  const routes=new Map(), seen=[];
  const register={get:()=>{},post:(path,handler)=>routes.set(path,handler),put:()=>{},patch:()=>{},use:()=>{}};
  const question='Quels justificatifs manquent en novembre ?';
  const trap=()=>assert.fail('An ordinary source read must not run the action planner');
  const model=caseName=>async options=>{
   seen.push(caseName);
   assert.equal(options.editable,false);
   assert.deepEqual(options.items.map(({kind,id,version})=>({kind,id,version})),[ref]);
   assert.equal(options.items[0].text,source.text);
   return answerWithContext(options,async()=>({output:{answer:'Il manque deux justificatifs.',
    passages:[{index:0,quote:before}],before,after}}));
  };
  registerAiRoutes(register,{tenantWork:(_id,work)=>work(db,stores,actor),contextModel:model('manager'),agentModel:trap});
  registerPublicAi(register,{limited:async()=>{},available:()=>true,contextModel:model('demo'),agentModel:trap});
  const body={question,context:[ref]}, replies=[];
  const response={json:value=>replies.push(value)};
  await routes.get('/api/chat/context')({accountId:actor.id,body},response);
  await routes.get('/api/public/demo-context-chat')({body:{...body,persona:'user-lea'},headers:{},socket:{remoteAddress:'test'}},response);
  assert.equal(replies.length,2);
  for(const result of replies){
   assert.equal(result.engine,'ai');assert.equal(result.revision,undefined);
   assert.deepEqual(result.references,[{...ref,quote:before}]);
   assert.equal('actions' in result,false);assert.equal('runId' in result,false);
  }
  assert.deepEqual(seen,['manager','demo']);
 }finally{
  if(originalEnabled===undefined)delete process.env.TACIVORA_AI_ENABLED;
  else process.env.TACIVORA_AI_ENABLED=originalEnabled;
 }
});
