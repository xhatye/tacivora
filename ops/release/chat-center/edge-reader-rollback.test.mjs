import test from 'node:test';
import assert from 'node:assert/strict';
import {registerOntologyRoutes} from '../../../server/ontology-routes.mjs';
import {ontologySnapshot, ontologyInput, saveOntologyRun, validateOntologyResult} from '../../../shared/handover-ontology.mjs';

const user={id:'manager-test',tenant:'cabinet-test',role:'manager',access:['dossier-test'],active:true};
const due='2026-04-15';
const base={type:'update_task',clientId:'dossier-test',targetId:'task-test',version:1,
 title:'Vérifier la déclaration fictive',ownerId:user.id,due:null};

function fixture(){
 const rows=[{id:'dossier-test',kind:'clients',tenant:user.tenant,version:1},
  {id:'task-test',kind:'tasks',client:'dossier-test',tenant:user.tenant,version:1,
   title:'Vérifier le dossier fictif',ownerId:user.id,due,done:true}];
 const changed=[];
 const store={
  list:async(kind,tenant)=>rows.filter(r=>r.kind===kind&&r.tenant===tenant),
  get:async(id,kind,tenant)=>rows.find(r=>r.id===id&&r.kind===kind&&r.tenant===tenant),
  portfolioMembers:async()=>[user],
  put:async(kind,tenant,client,data)=>{
   changed.push('put:'+kind);
   const row={...data,id:crypto.randomUUID(),kind,tenant,client,version:1};
   rows.push(row);return row;
  },
  update:async(row,version,data)=>{
   changed.push('update:'+row.kind);
   assert.equal(row.version,version);Object.assign(row,data);row.version++;return row;
  },
  audit:async()=>{changed.push('audit')},
 };
 const actions=new Map();
 let requestedClear=false;
 registerOntologyRoutes({post:(route,handler)=>actions.set(route,handler),get:(route,handler)=>actions.set(route,handler)},{
  tenantWork:async(id,fn)=>{assert.equal(id,user.id);return fn(Object.create(null),store,user)},
  reserve:async()=>{},
  access:async()=>({model:'fictional'}),
  model:async({snapshot,input})=>validateOntologyResult({
    answer:'Proposition fictive.',actions:[{...base,...(requestedClear?{clearDeadline:true}:{})}]},snapshot,input),
 });
 async function req(route,body,params={}){
  let response;
  await actions.get(route)({body,params,accountId:user.id},{json:x=>{response=x}});
  return response;
 }
 async function storedFromWriter(clear){
  const input=ontologyInput({scope:'dossier-test',question:'Modifier la tâche fictive.',taskDeadlineClearPreview:true});
  const snapshot=await ontologySnapshot(store,user,{scope:'dossier-test'});
  const modelOutput={answer:'Proposition fictive.',actions:[{...base,...(clear?{clearDeadline:true}:{})}]};
  const result=validateOntologyResult(modelOutput,snapshot,input);
  return saveOntologyRun(store,user,snapshot,input,result);
 }
 const propose=(body)=>req('/api/ontology/chat',{scope:'dossier-test',question:'Modifier la tâche fictive.',...body});
 const apply=(id,body)=>req('/api/ontology/runs/:id/apply',body,{id});
 const read=(id)=>req('/api/ontology/runs/:id',undefined,{id});
 return {storedFromWriter,propose,apply,read,task:rows[1],changed,setClear:()=>{requestedClear=true}};
}

test('existing v80 removal draft stays readable but no old or new UI can confirm it during rollback',async()=>{
 const f=fixture(),run=await f.storedFromWriter(true);
 assert.equal((await f.read(run.id)).status,'proposed');
 assert.equal(run.result.actions[0].clearDeadline,true);
 for(const body of [{confirmed:true},{confirmed:true,taskDeadlineClearPreview:true}]){
  await assert.rejects(f.apply(run.id,body),{status:409});
 }
 assert.deepEqual(f.changed,['put:ontology-runs']);
 assert.equal(f.task.version,1);
 assert.equal(f.task.due,due);
 assert.equal(f.task.done,true);
});

test('the rollback cannot propose a fresh removal even when a caller advertises the UI capability',async()=>{
 const f=fixture();
 f.setClear();
 await assert.rejects(f.propose({taskDeadlineClearPreview:true}),{status:409});
 assert.deepEqual(f.changed,[]);
});

test('ordinary writer drafts still apply once and an ordinary fresh draft still preserves null fields',async()=>{
 const f=fixture(),run=await f.storedFromWriter(false);
 await f.apply(run.id,{confirmed:true,taskDeadlineClearPreview:true});
 const second=await f.apply(run.id,{confirmed:true});
 assert.equal(second.status,'applied');
 assert.equal(f.task.version,2);
 assert.equal(f.task.due,due);
 assert.equal(f.task.done,true);
 assert.deepEqual(f.changed,['put:ontology-runs','update:tasks','update:ontology-runs','audit']);
 const fresh=fixture(),proposed=await fresh.propose({taskDeadlineClearPreview:true});
 assert.equal(proposed.actions[0].due,due);
 assert.equal(proposed.actions[0].done,true);
 assert.deepEqual(fresh.changed,['put:ontology-runs']);
});
