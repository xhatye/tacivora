import test from 'node:test';
import assert from 'node:assert/strict';
import {
 applyOntologyRun, ontologyInput, ontologySnapshot, saveOntologyRun, validateOntologyResult
} from '../shared/handover-ontology.mjs';

const user={id:'auteur-fictif',tenant:'cabinet-fictif',role:'manager',active:true,access:['client-fictif','client-voisin']};
const due='2026-12-19';
function fixture(){
 const rows=[];
 const store={
  list:async(kind,tenant)=>rows.filter(r=>r.kind===kind&&r.tenant===tenant),
  get:async(id,kind,tenant)=>rows.find(r=>r.id===id&&r.kind===kind&&r.tenant===tenant),
  portfolioMembers:async()=>[user],
  put(kind,tenant,client,data){
   const row={...data,id:data.id??crypto.randomUUID(),kind,tenant,client,version:1};
   rows.push(row);
   return row;
  },
  update(row,version,data){
   assert.equal(version,row.version);
   return Object.assign(row,data,{version:row.version+1});
  },
  audit:async()=>{},
 };
 for(const id of user.access)store.put('clients',user.tenant,null,{id});
 const target=store.put('tasks',user.tenant,'client-fictif',{
  id:'tache-fictive',title:'Vérifier le dossier',ownerId:user.id,due,done:true,campaignId:'passation-fictive',
 });
 const other=store.put('tasks',user.tenant,'client-voisin',{
  id:'tache-voisine',title:'Contrôler le dossier voisin',ownerId:user.id,due,done:false,campaignId:'passation-voisine',
 });
 return {store,target,other};
}
const input=ontologyInput({question:'Renomme uniquement la tâche.',scope:'client-fictif'});
const currentInput=ontologyInput({question:'Supprime l’échéance de la tâche.',scope:'client-fictif',taskDeadlineClearPreview:true});
const action=(fields={})=>({type:'update_task',clientId:'client-fictif',targetId:'tache-fictive',
 version:1,title:'Vérifier les documents',ownerId:user.id,...fields});
const proposal=actions=>({answer:'Proposition fictive.',actions});

test('rename preserves the approved deadline and completion status which the model omitted',async()=>{
 const {store,target,other}=fixture();
 const snapshot=await ontologySnapshot(store,user,{scope:input.scope});
 const result=validateOntologyResult(proposal([action()]),snapshot,input);
 assert.equal(result.actions[0].due,due);
 assert.equal(result.actions[0].done,true);
 const run=await saveOntologyRun(store,user,snapshot,input,result);
 assert.equal(target.title,'Vérifier le dossier','a draft never changes the task');
 const applied=await applyOntologyRun(store,user,run.id,snapshot);
 assert.equal(target.title,'Vérifier les documents');
 assert.equal(target.due,due);
 assert.equal(target.done,true);
 assert.equal(target.campaignId,'passation-fictive');
 assert.equal(other.version,1);
 assert.deepEqual(await applyOntologyRun(store,user,run.id,await ontologySnapshot(store,user,{scope:input.scope})),applied);
 assert.equal(target.version,2);
});

test('provider null preserves, explicit clear removes, and explicit false reopens',async()=>{
 const {store,target}=fixture();
 const snapshot=await ontologySnapshot(store,user,{scope:input.scope});
 const provisional=validateOntologyResult(proposal([action({due:null,done:null,clearDeadline:null})]),snapshot,input);
 assert.equal(provisional.actions[0].done,true);
 assert.equal(provisional.actions[0].due,due);
 assert.throws(()=>validateOntologyResult(proposal([action({due:null,done:false,clearDeadline:true})]),snapshot,input),{status:409});
 const result=validateOntologyResult(proposal([action({due:null,done:false,clearDeadline:true})]),snapshot,currentInput);
 assert.equal(result.actions[0].due,null);
 assert.equal(result.actions[0].clearDeadline,true);
 assert.equal(result.actions[0].done,false);
 const run=await saveOntologyRun(store,user,snapshot,currentInput,result);
 assert.equal(run.input.taskDeadlineClearPreview,true);
 await assert.rejects(applyOntologyRun(store,user,run.id,snapshot),{status:409});
 assert.equal(target.due,due);
 await applyOntologyRun(store,user,run.id,snapshot,{taskDeadlineClearPreview:true});
 assert.equal(target.due,null);
 assert.equal(target.clearDeadline,undefined,'never persist approval marker on the task');
 assert.equal(target.done,false);
});

test('access and target version are enforced before normalizing fields',async()=>{
 const {store}=fixture();
 const snapshot=await ontologySnapshot(store,user,{scope:input.scope});
 assert.throws(()=>validateOntologyResult(proposal([action({targetId:'tache-voisine'})]),snapshot,input),{status:409});
 assert.throws(()=>validateOntologyResult(proposal([action({version:2})]),snapshot,input),{status:409});
 assert.throws(()=>validateOntologyResult(proposal([action({due:'2026-02-31'})]),snapshot,input),{status:400});
 assert.throws(()=>validateOntologyResult(proposal([action({due,clearDeadline:true})]),snapshot,currentInput),{status:400});
 assert.throws(()=>validateOntologyResult(proposal([action({clearDeadline:'true'})]),snapshot,input),{status:400});
});

test('stored values must match new validation before the first write in an entire plan',async()=>{
 const {store,target}=fixture();
 const snapshot=await ontologySnapshot(store,user,{scope:input.scope});
 const result=validateOntologyResult(proposal([
  {type:'create_task',clientId:input.scope,title:'Préparer le mandat',ownerId:user.id},
  action(),
 ]),snapshot,input);
 result.actions[1].due=null; // legacy normalized provider null, no explicit clear marker
 const run=await saveOntologyRun(store,user,snapshot,input,result);
 await assert.rejects(applyOntologyRun(store,user,run.id,snapshot),{status:409,message:/nouvelle préparation/});
 assert.equal((await store.list('tasks',user.tenant)).length,2);
 assert.equal(target.due,due);
 assert.equal(target.version,1);
});
