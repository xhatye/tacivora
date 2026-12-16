import {ontologyInput,ontologySnapshot,saveOntologyRun,applyOntologyRun,checkOntologyRunReadScope} from '../shared/handover-ontology.mjs';
import {interpretOntology} from './ontology-model.mjs';
import {ontologyDeadline} from './ontology-deadline.mjs';
import {fail} from './cloud-store.mjs';

export function registerOntologyRoutes(app,{tenantWork,access,reserve,model=interpretOntology}){
 const snapshot=async(store,user,scope,state)=>ontologySnapshot(store,user,{scope,allowClient:async c=>access(store,user,c,state)});
 app.post('/api/ontology/chat',async(req,res)=>{
  const {signal,dispose}=ontologyDeadline(res);
  try{
   const input=ontologyInput(req.body);
   const prepared=await tenantWork(req.accountId,async(db,store,user)=>{
    const state=await access(store,user);
    const graph=await snapshot(store,user,input.scope,state);
    signal.throwIfAborted();
    await reserve(db,user.tenant,store);
    return {snapshot:graph,modelId:state.model};
   });
   let result;try{result=await model({...prepared,input,signal})}catch(e){console.error('ontology-inference-failed',e.name,e.status??0);if(e.status)throw e;fail('L’IA n’a pas pu préparer une réponse fiable. Réessayez.',503)}
   signal.throwIfAborted();
   const run=await tenantWork(req.accountId,async(_db,store,user)=>{
    const state=await access(store,user);
    const current=await snapshot(store,user,input.scope,state);
    if(JSON.stringify(current)!==JSON.stringify(prepared.snapshot))fail('Les dossiers ou les accès ont changé pendant la préparation.',409);
    signal.throwIfAborted();
    const saved=await saveOntologyRun(store,user,current,input,result);
    signal.throwIfAborted();
    return saved;
   });
   res.json({...result,runId:run.id});
  }catch(error){
   if(signal.aborted)fail('L’IA a mis trop de temps à répondre. Réessayez.',503);
   throw error;
  }finally{dispose()}
 });
 app.post('/api/ontology/runs/:id/apply',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  if(req.body?.confirmed!==true)fail('Confirmez le plan à enregistrer.');
  const run=await store.get(req.params.id,'ontology-runs',user.tenant);
  if(!run||run.authorId!==user.id)fail('Proposition introuvable.',404);
  const state=await access(store,user);const graph=await snapshot(store,user,run.scope,state);
  return applyOntologyRun(store,user,run.id,graph);
 })));
 app.get('/api/ontology/runs/:id',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  const run=await store.get(req.params.id,'ontology-runs',user.tenant);if(!run||run.authorId!==user.id)fail('Proposition introuvable.',404);
  const state=await access(store,user);const graph=await snapshot(store,user,run.scope,state);
  checkOntologyRunReadScope(run,graph);
  return {status:run.status,applied:run.applied,expires:run.expires};
 })));
}
