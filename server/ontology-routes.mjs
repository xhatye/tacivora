import {registerModelConsent,selectChatModel,providerAdapter} from './chat-models.mjs';
import {ontologyInput,ontologySnapshot,saveOntologyRun,applyOntologyRun} from '../shared/handover-ontology.mjs';
import {interpretOntology} from './ontology-model.mjs';
import {fail} from './cloud-store.mjs';

export function registerOntologyRoutes(app,{tenantWork,access,reserve,model=interpretOntology}){
 registerModelConsent(app,tenantWork,access);
 const snapshot=async(store,user,scope,state)=>ontologySnapshot(store,user,{scope,allowClient:async c=>access(store,user,c,state)});
 app.post('/api/ontology/chat',async(req,res)=>{
  const input=ontologyInput(req.body);
  const prepared=await tenantWork(req.accountId,async(db,store,user)=>{
   const state=await access(store,user);
   const modelId=selectChatModel(state,req.body.modelId);
   const option=state.chatModels?.find(m=>m.id===modelId&&m.enabled);
   const graph=await snapshot(store,user,input.scope,state);
   await reserve(db,user.tenant,store,option);
   return {snapshot:graph,modelId,binding:option?.binding};
  });
  let result;try{result=await model({...prepared,input},prepared.binding?providerAdapter(prepared.modelId):undefined)}catch(e){console.error('ontology-inference-failed',e.name,e.status??0);if(e.status)throw e;fail('L’IA n’a pas pu préparer une réponse fiable. Réessayez.',503)}
  const run=await tenantWork(req.accountId,async(_db,store,user)=>{
   const state=await access(store,user);
   if(prepared.binding&&(!state.realDataEnabled||!state.chatModels?.some(m=>m.enabled&&m.id===prepared.modelId&&m.binding===prepared.binding)))fail('Autorisation du modèle modifiée.',403);
   const current=await snapshot(store,user,input.scope,state);
   if(JSON.stringify(current)!==JSON.stringify(prepared.snapshot))fail('Les dossiers ou les accès ont changé pendant la préparation.',409);
   return saveOntologyRun(store,user,current,input,result);
  });
  res.json({...result,modelId:prepared.modelId,runId:run.id});
 });
 app.post('/api/ontology/runs/:id/apply',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  if(req.body?.confirmed!==true)fail('Confirmez le plan à enregistrer.');
  const run=await store.get(req.params.id,'ontology-runs',user.tenant);
  if(!run||run.authorId!==user.id)fail('Proposition introuvable.',404);
  const state=await access(store,user);const graph=await snapshot(store,user,run.scope,state);
  // Turning this off stops new point links; it does not hide or erase links already saved.
  const persistPointLinks=process.env.TACIVORA_AI_POINT_LINK_WRITES==='true';
  return applyOntologyRun(store,user,run.id,graph,{persistPointLinks});
 })));
 app.get('/api/ontology/runs/:id',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  const run=await store.get(req.params.id,'ontology-runs',user.tenant);if(!run||run.authorId!==user.id)fail('Proposition introuvable.',404);
  const state=await access(store,user);const graph=await snapshot(store,user,run.scope,state),ids=new Set(graph.objects.filter(o=>o.kind==='dossier').map(o=>o.id));
  if(run.result.actions.some(a=>!ids.has(a.clientId)))fail('Un dossier du plan n’est plus accessible.',403);
  return {status:run.status,applied:run.applied,expires:run.expires};
 })));
}
