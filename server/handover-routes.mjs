import {registerMatrixRoutes} from './matrix.mjs';
import {requireDossierFeatures} from './feature-access.mjs';
import {templateId,INTERVIEW_TEMPLATES} from './generated/workflow-model.mjs';
import {HandoverService} from './generated/handover-service.mjs';
import {fail} from './cloud-store.mjs';
import {BLOCKS} from './seed.mjs';
import {registerConnections} from './connections.mjs';
import {cleanFollowups} from './generated/handover-logic.mjs';
import {requireCurrentConversationHandoverEvidence,saveConversationHandoverDraft} from '../shared/conversation-handover.mjs';
import {checkHandoverApplyRequest,requireApprovedHandoverNote} from '../shared/guided-handover-actions.mjs';
// Writer candidate after compatible reader validation only.
export const vatFollowUpWriteOptIn=()=>true;
export function registerHandoverRoutes(app,{work,connector,realPortfolioAllowed,isVatFollowUpWriteEnabled=()=>false}){
 registerMatrixRoutes(app,{work});
 registerConnections(app,{work,realCabinetAllowed:realPortfolioAllowed});
 const route=(method,path,fn)=>app[method]('/api'+path,async(req,res)=>res.json(await work(req,async(store,user)=>fn(new HandoverService(store,user),req,store,user))));
 route('post','/clients/:id/instructions',(s,r)=>s.captureInstruction(r.params.id,r.body));
 route('post','/clients/:id/conversation-handover-drafts',async(s,r,store,user)=>{
  if(!(await realPortfolioAllowed?.(store,user)))fail('Les notes de passation nécessitent un cabinet prêt à traiter des données réelles.',403);
  return saveConversationHandoverDraft(store,user,s,r.params.id,r.body,{allowCustomQuestions:true});
 });
 route('post','/clients/:id/agent-actions',(s,r)=>s.applyAgentPlan(r.params.id,r.body));
 route('post','/clients/:id/conversation-handover-apply',async(s,r,store,user)=>{
  s.manager();await s.client(r.params.id);
  if(!(await realPortfolioAllowed?.(store,user)))fail('Le cabinet n’est pas prêt à utiliser les données de ce dossier.',403);
  const input=checkHandoverApplyRequest(r.body);
  const note=requireApprovedHandoverNote(await store.get(input.noteId,'cards',user.tenant),{...input,tenant:user.tenant,client:r.params.id});
  await requireCurrentConversationHandoverEvidence(store,note);
  return s.applyAgentPlan(r.params.id,input,{noteReferenceOnly:true});
 });
 route('get','/clients/:id/agent-participants',(s,r)=>s.agentParticipants(r.params.id));
 route('put','/clients/:id/handover-plan',(s,r)=>s.savePlan(r.params.id,r.body));
 route('post','/vat/portfolio-import',(s,r,store,user)=>s.importVatPortfolio(r.body,async()=>Boolean(await realPortfolioAllowed?.(store,user))));
 route('post','/campaigns/:id/vat-covers',(s,r)=>s.scheduleVatCover(r.params.id,r.body));
 route('patch','/campaigns/:id/participants',(s,r)=>s.setCampaignParticipants(r.params.id,r.body));
 route('patch','/vat-covers/:id',(s,r)=>s.updateVatCover(r.params.id,r.body));
 // Roll back the new write independently; old receipts still need the reader projection.
 route('post','/vat-covers/:id/entries/:entryId/follow-up',(s,r)=>{
  if(isVatFollowUpWriteEnabled()!==true)fail('La création de tâches depuis le journal est indisponible.',503);
  return s.createVatFollowUp(r.params.id,r.params.entryId,r.body);
 });
 route('get','/clients/:id/handover',(s,r)=>s.report(r.params.id));
 route('put','/clients/:id/interview',async(s,r,store,user)=>{if(!['admin','manager','contributor'].includes(user.role))fail('Votre rôle ne permet pas cette action.',403);await s.client(r.params.id);const answers={};for(const b of BLOCKS){const value=r.body.answers?.[b.key]||'';if(typeof value!=='string'||value.length>10000)fail('Réponse trop longue.');answers[b.key]=value}const old=(await store.list('interviews',user.tenant)).find(i=>i.client===r.params.id&&i.authorId===user.id);const followupAnswers=cleanFollowups(r.body.followupAnswers===undefined?old?.followupAnswers:r.body.followupAnswers);const selectedTemplate=templateId(r.body.templateId??old?.templateId??'general');const templateVersion=INTERVIEW_TEMPLATES[selectedTemplate].version;let result;if(old){const{id,tenant,client,version,created,updated,...p}=old;result=await store.update(old,r.body.version,{...p,answers,followupAnswers,templateId:selectedTemplate,templateVersion})}else result=await store.put('interviews',user.tenant,r.params.id,{authorId:user.id,answers,followupAnswers,templateId:selectedTemplate,templateVersion});await s.syncInterview(old,result);await store.audit(user,'Entretien enregistré',r.params.id);return result});
 route('post','/clients/:id/handover/questions',(s,r)=>s.ask(r.params.id,r.body));
 route('post','/handover/questions/:id/answer',(s,r)=>s.answer(r.params.id,r.body));
 route('post','/handover/questions/:id/close',(s,r)=>s.closeQuestion(r.params.id,r.body));
 route('post','/clients/:id/handover/receive',(s,r)=>s.receive(r.params.id,r.body));
 route('post','/clients/:id/handover/resolve',(s,r)=>s.resolveFinding(r.params.id,r.body));
 route('patch','/sources/:id/content',(s,r)=>s.replaceSource(r.params.id,r.body));
 route('get','/sources/:id/history',(s,r)=>s.sourceHistory(r.params.id));
 route('get','/clients/:id/source-passages',(s,r)=>s.dossierPassages(r.params.id));
 route('get','/sources/:id/passages',(s,r)=>s.sourcePassages(r.params.id));
 route('post','/sources/:id/passages',(s,r)=>s.saveSourcePassage(r.params.id,r.body));
 route('patch','/source-passages/:id',(s,r)=>s.updateSourcePassage(r.params.id,r.body,r.body.remove===true));
 route('post','/cards/:id/archive',(s,r)=>s.archiveCard(r.params.id,r.body));
 route('post','/cards/:id/publish',async(s,r,store,user)=>{
  const card=await store.get(r.params.id,'cards',user.tenant);
  if(card?.handoverIntakeHash){s.manager();await s.client(card.client);await requireCurrentConversationHandoverEvidence(store,card);}
  return s.publish(r.params.id,r.body);
 });
 route('post','/imports',async(s,r)=>{if(!Array.isArray(r.body.documents)||!r.body.documents.length||r.body.documents.length>20)fail('Choisissez entre 1 et 20 documents.');const groups=new Map();let chars=0;for(const d of r.body.documents){if(!d||typeof d.clientId!=='string'||!['txt','md','pdf','docx'].includes(d.type))fail('Choisissez un dossier et un format pour chaque document.');chars+=typeof d.content==='string'?d.content.length:0;if(chars>600000)fail('Le lot dépasse 600 000 caractères de texte.');if(!groups.has(d.clientId))groups.set(d.clientId,[]);groups.get(d.clientId).push({name:d.name,content:d.content,type:d.type})}for(const id of groups.keys())await s.client(id);const documents=[];for(const[id,docs]of groups)documents.push(...(await s.importTexts(id,docs)).documents);return{documents}});
 route('get','/clients/:id/connector',async(s,r,store,user)=>{const dossier=await s.client(r.params.id);if(!['admin','manager'].includes(user.role))fail('Un responsable doit gérer la connexion.',403);await requireDossierFeatures(store,user,dossier,realPortfolioAllowed);return connector?connector.status(user,r.params.id):{available:false,provider:'microsoft',reason:'Le compte Microsoft du cabinet doit être autorisé avant la première connexion.'}});
 if(connector)app.post('/api/clients/:id/connector/sync',async(req,res)=>{
  const prepared=await work(req,async(store,user)=>{
   const dossier=await new HandoverService(store,user).client(req.params.id);
   if(!['admin','manager'].includes(user.role))fail('Un responsable doit gérer la connexion.',403);
   await requireDossierFeatures(store,user,dossier,realPortfolioAllowed);
   return connector.prepare(user,req.params.id,store);
  });
  const imported=await connector.read(prepared);
  res.json(await work(req,async(store,user)=>{await requireDossierFeatures(store,user,await new HandoverService(store,user).client(req.params.id),realPortfolioAllowed);await connector.recheck(user,req.params.id,prepared);const service=new HandoverService(store,user);const result=imported.documents.length?await service.importTexts(req.params.id,imported.documents):{documents:[]};let withdrawn=0;if(imported.namespace)for(const old of(await store.list('sources',user.tenant)).filter(s=>s.client===req.params.id&&!s.deleted&&s.externalKey?.startsWith(imported.namespace)&&!imported.documents.some(d=>d.externalKey===s.externalKey))){await service.withdrawSource(old.id);withdrawn++}await store.put('connector-runs',user.tenant,req.params.id,{provider:'microsoft',actor:user.name,completedAt:new Date().toISOString(),imported:result.documents.length,skipped:imported.skipped});return{...result,skipped:imported.skipped,withdrawn}}));
 });
}
