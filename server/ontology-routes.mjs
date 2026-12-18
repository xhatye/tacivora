import {selectChatModel} from './chat-models.mjs';
import {ontologyInput,ontologySnapshot,saveOntologyRun,applyOntologyRun} from '../shared/handover-ontology.mjs';
import {interpretOntology} from './ontology-model.mjs';
import {fail} from './cloud-store.mjs';

export function registerOntologyRoutes(app,{tenantWork,access,reserve,model=interpretOntology}){
 const snapshot=async(store,user,scope,state)=>ontologySnapshot(store,user,{scope,allowClient:async c=>access(store,user,c,state)});
 app.post('/api/ontology/chat',async(req,res)=>{
  const input=ontologyInput(req.body);
  const prepared=await tenantWork(req.accountId,async(db,store,user)=>{
   const state=await access(store,user);
   const graph=await snapshot(store,user,input.scope,state);
   const modelId=selectChatModel(state,req.body?.modelId);
   const generate=await reserve(db,user.tenant,store,req.accountId,modelId);
   return {snapshot:graph,modelId,generate};
  });
  let result;try{result=await model({...prepared,input},prepared.generate)}catch(e){console.error('ontology-inference-failed',e.name,e.status??0);if(e.status)throw e;fail('L’IA n’a pas pu préparer une réponse fiable. Réessayez.',503)}
  const run=await tenantWork(req.accountId,async(_db,store,user)=>{
   const currentAccess=await access(store,user);
   selectChatModel(currentAccess,prepared.modelId);
   const current=await snapshot(store,user,input.scope,currentAccess);
   if(JSON.stringify(current)!==JSON.stringify(prepared.snapshot))fail('Les dossiers ou les accès ont changé pendant la préparation.',409);
   return saveOntologyRun(store,user,current,input,result);
  });
  res.json({...result,runId:run.id});
 });
 app.post('/api/ontology/runs/:id/apply',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  if(req.body?.confirmed!==true)fail('Confirmez le plan à enregistrer.');
  const run=await store.get(req.params.id,'ontology-runs',user.tenant);
  if(!run||run.authorId!==user.id)fail('Proposition introuvable.',404);
  await access(store,user);const graph=await snapshot(store,user,run.scope);
  // Server-only rollback guard for newly written point links.
  const persistPointLinks=true; // Writer candidate after validation only.
  return applyOntologyRun(store,user,run.id,graph,{persistPointLinks,taskDeadlineClearPreview:req.body?.taskDeadlineClearPreview===true});
 })));
 app.get('/api/ontology/runs/:id',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  const run=await store.get(req.params.id,'ontology-runs',user.tenant);if(!run||run.authorId!==user.id)fail('Proposition introuvable.',404);
  await access(store,user);const graph=await snapshot(store,user,run.scope),ids=new Set(graph.objects.filter(o=>o.kind==='dossier').map(o=>o.id));
  if(run.result.actions.some(a=>!ids.has(a.clientId)))fail('Un dossier du plan n’est plus accessible.',403);
  return {status:run.status,applied:run.applied,expires:run.expires};
 })));
}
