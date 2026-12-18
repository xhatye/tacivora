import {accountBudget,weeklyTokens} from './weekly-tokens.mjs';
import {modelAccess,paidPlan,registerModelConsent,selectChatModel} from './chat-models.mjs';
import {realFeatureState,requireDossierFeatures} from './feature-access.mjs';
import {validateAudio,validateTranscript} from './voice-input.mjs';
import {interviewText} from './generated/handover-logic.mjs';
import {fail,text,payload,requireRole,checkAccess} from './cloud-store.mjs';
import {BLOCKS} from './seed.mjs';
import {activeAiModels,isAiModel,PROMPT_VERSION,hash,boundContext,validateDraft,validateAnswer,validateFollowups,callGroundedModel} from './grounded-ai.mjs';
import {organizeWithModel} from './instruction-ai.mjs';
import {answerWithContext,contextRefs} from './context-chat.mjs';
import {planAgent} from './agent-planner.mjs';
import {parseChatAttachmentPreview,previewContextFromExcerpts,readChatAttachmentAnswer} from '../shared/chat-attachment-preview.mjs';
import {requireCurrentConversationHandoverEvidence} from '../shared/conversation-handover.mjs';
import {checkHandoverProposalRequest,requireApprovedHandoverNote,handoverActionExcerpts,narrowHandoverActionProposal} from '../shared/guided-handover-actions.mjs';
import {registerOntologyRoutes} from './ontology-routes.mjs';
import {registerResumptionBrief,resumptionBriefEnabled} from './resumption-brief.mjs';
import {CABINET_AI_DAILY,CABINET_AI_WEEKLY,CABINET_AI_MONTHLY,aiPeriods} from './ai-usage.mjs';
import {INSTRUCTION_LIMIT} from './generated/instruction.mjs';

import {aiProcessor,usesDirectGemini,directGeminiReady} from './gemini-provider.mjs';
export const aiAvailable=()=>process.env.TACIVORA_AI_ENABLED==='true'&&(!usesDirectGemini()||directGeminiReady());
export async function aiState(store,user,realCabinetAllowed){
 const realFeatures=await realFeatureState(store,user,realCabinetAllowed);
 const settings=(await store.list('ai-settings',user.tenant))[0];
 const trial=await store.get('ai-trial:'+user.id,'ai-trial-settings',user.tenant);
 const cabinetEnabled=aiAvailable()&&settings?.enabled===true&&(settings.processor??'vercel-google')===aiProcessor();
 const trialEnabled=aiAvailable()&&trial?.enabled===true&&trial.processor===aiProcessor()&&trial.actorId===user.id&&settings?.pausedAll!==true;
 const weekly=weeklyTokens[await paidPlan(store,user.tenant)];
 const chatModels=weekly&&realFeatures.enabled&&cabinetEnabled?await modelAccess(store,user):[];
 return {chatModels,available:aiAvailable(),enabled:cabinetEnabled||trialEnabled,cabinetEnabled,trialEnabled,
  resumptionBriefEnabled:resumptionBriefEnabled()&&(cabinetEnabled||trialEnabled),
  model:isAiModel(settings?.model)?settings.model:activeAiModels()[0].id,models:activeAiModels(),
  mode:realFeatures.enabled&&cabinetEnabled?'cabinet':'fictional-only',realDataEnabled:realFeatures.enabled&&cabinetEnabled,
  realDataEligible:realFeatures.eligible,realFeaturesPolicyHash:realFeatures.policyHash,realFeaturesVersion:realFeatures.version,
  zeroRetention:false,...(weekly?{weeklyTokens:weekly}:{dailyLimit:CABINET_AI_DAILY,monthlyGlobalLimit:CABINET_AI_MONTHLY})};
}
async function requireEnabled(store,user,realCabinetAllowed,dossier){const state=await aiState(store,user,realCabinetAllowed);if(!state.enabled||dossier?.dataScope==='real'&&!state.cabinetEnabled)fail('Activez l’IA dans les paramètres du cabinet, ou choisissez la recherche documentaire.',503);return state}

async function context(store,user,client,purpose){
 if(purpose==='transcribe')return [];
 if(purpose==='question')return boundContext((await store.list('cards',user.tenant)).filter(c=>c.client===client&&c.status==='published'&&!c.invalidated).map(c=>({id:c.id,title:c.title,text:c.content,version:c.version,sourceIds:c.sourceIds})));
 const sources=(await store.list('sources',user.tenant)).filter(s=>s.client===client),currentHashes=new Set();
 for(const interview of (await store.list('interviews',user.tenant)).filter(i=>i.client===client))for(const b of BLOCKS){
  const content=interviewText(interview,b.key).trim();if(!content||content.length<30)continue;
  const fingerprint=hash(interview.id+b.key+content);currentHashes.add(fingerprint);
  // A withdrawn snapshot is not silently reintroduced from an old interview.
  const existing=sources.find(s=>s.hash===fingerprint||!s.deleted&&s.type==='interview'&&s.authorId===interview.authorId&&s.text===content);if(existing){currentHashes.add(existing.hash);continue}
  sources.push(await store.put('sources',user.tenant,client,{name:'Entretien · '+b.name,text:content,type:'interview',status:'ready',authorId:interview.authorId,deleted:false,hash:fingerprint}));
 }
 return boundContext(sources.filter(s=>!s.deleted&&(purpose!=='draft'||s.type!=='instruction')&&(s.type!=='interview'||currentHashes.has(s.hash))).map(s=>({id:s.id,title:s.name,text:s.text,version:s.version})).sort((a,b)=>a.id.localeCompare(b.id)));
}
// Shared across tenants, independent of cabinet deletion. Never stores prompts or identities.
async function reserve(db,tenant,namespace){
 await db.query("select pg_advisory_xact_lock(hashtextextended('tacivora-ai-budget',0))");
 const at=new Date(),month=at.toISOString().slice(0,7),{day,week}=aiPeriods(at);
 const limits=[[hash(namespace+':ai-month:'+month),CABINET_AI_MONTHLY],[hash(namespace+':ai-day:'+tenant+day),CABINET_AI_DAILY],
  [hash(namespace+':ai-week:'+tenant+week),CABINET_AI_WEEKLY]];
 for(const [key,max] of limits){const r=(await db.query('select count from tacivora_private.rate_limits where key=$1',[key])).rows[0];if(r?.count>=max)fail('Le quota IA du cabinet est atteint. Le mode documentaire reste disponible.',429)}
 for(const [key] of limits)await db.query("insert into tacivora_private.rate_limits(key,count,expires) values($1,1,now()+interval '40 days') on conflict(key) do update set count=tacivora_private.rate_limits.count+1",[key]);
}
export function registerAiRoutes(app,{tenantWork,model=callGroundedModel,instructionModel=organizeWithModel,contextModel=answerWithContext,agentModel=planAgent,budgetNamespace='production',realCabinetAllowed}){
 registerModelConsent(app,tenantWork,(store,user)=>aiState(store,user,realCabinetAllowed));
 const budget=accountBudget({tenantWork,namespace:budgetNamespace,legacy:reserve,access:(store,user)=>requireEnabled(store,user,realCabinetAllowed)});
 registerOntologyRoutes(app,{tenantWork,reserve:budget,access:async(store,user,dossier,authorized)=>{
  const state=authorized??await requireEnabled(store,user,realCabinetAllowed);
  if(dossier){
   if(dossier.dataScope!=='fictional'&&!state.realDataEnabled)return false;
   await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
   if(dossier.dataScope==='real'&&!state.cabinetEnabled)return false;
  }
  return dossier?true:state;
 }});
 registerResumptionBrief(app,{tenantWork,reserve:budget,
  requireContext:(store,user,dossier)=>requireDossierFeatures(store,user,dossier,realCabinetAllowed),
  requireAi:async(store,user,dossier)=>{
   await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
   const state=await requireEnabled(store,user,realCabinetAllowed,dossier);
   if(dossier.dataScope==='real'&&!state.realDataEnabled)fail('L’IA des dossiers réels n’est pas autorisée.',403);
   return state;
  }});
 app.post('/api/ai/trial',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  requireRole(user,['admin','manager','contributor']);
  if(req.body.processorAcknowledged!==true||!aiAvailable())fail('Confirmez les informations de traitement pour activer vos essais IA.',409);
  if((await store.list('ai-settings',user.tenant))[0]?.pausedAll===true)fail('L’administration a suspendu l’IA pour ce cabinet.',403);
  const id='ai-trial:'+user.id,old=await store.get(id,'ai-trial-settings',user.tenant);
  const value={actorId:user.id,enabled:true,processor:aiProcessor(),acknowledgedAt:new Date().toISOString()};
  if(old)await store.update(old,old.version,value);else await store.put('ai-trial-settings',user.tenant,null,value,id);
  await store.audit(user,'Essais IA personnels activés','Dossiers fictifs uniquement');
  return aiState(store,user,realCabinetAllowed);
 })));
 app.get('/api/clients/:id/ai-access',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  const dossier=await checkAccess(store,user,req.params.id);
  await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
  await requireEnabled(store,user,realCabinetAllowed,dossier);
  return {enabled:true};
 })));
 app.post('/api/clients/:id/conversation-handover-proposal',async(req,res)=>{
  const input=checkHandoverProposalRequest(req.body),client=req.params.id;
  const prepare=async(store,user)=>{
   requireRole(user,['admin','manager']);
   const dossier=await checkAccess(store,user,client);
   await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
   const modelId=(await requireEnabled(store,user,realCabinetAllowed,dossier)).model;
   const note=requireApprovedHandoverNote(await store.get(input.noteId,'cards',user.tenant),{...input,tenant:user.tenant,client});
   await requireCurrentConversationHandoverEvidence(store,note);
   return {modelId,items:handoverActionExcerpts(note,input.selections)};
  };
  const ctx=await tenantWork(req.accountId,async(db,store,user)=>{
   const next=await prepare(store,user);
   next.generate=await budget(db,user.tenant,store,req.accountId,next.modelId);
   return next;
  });
  let proposed;
  try{proposed=await agentModel({question:'Propose uniquement les tâches de reprise concrètes et vérifiables que ces extraits justifient. Ne suppose ni dates ni responsables.',...ctx},ctx.generate);}
  catch(error){if([403,409,429].includes(error?.status))throw error;fail('Aucune proposition IA disponible. Aucun changement n’a été appliqué.',503);}
  await tenantWork(req.accountId,async(_db,store,user)=>{
   if(hash(JSON.stringify(await prepare(store,user)))!==hash(JSON.stringify(ctx)))fail('La note ou les droits ont changé. Relancez la proposition.',409);
  });
  res.json(narrowHandoverActionProposal(proposed,ctx.items));
 });
 app.post('/api/clients/:id/chat-attachment-preview',async(req,res)=>{
  const {modelId:requested,...preview}=req.body??{};
  const input=parseChatAttachmentPreview(preview),client=req.params.id;
  const authorize=async(store,user)=>{
   requireRole(user,['admin','manager','contributor']);
   const dossier=await checkAccess(store,user,client);
   if(['archived','archivé','archivée'].includes(String(dossier.status??'').toLowerCase()))fail('Ce dossier n’est plus disponible.',404);
   await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
   const modelId=selectChatModel(await requireEnabled(store,user,realCabinetAllowed,dossier),requested);
   return {modelId,actor:user.id,tenant:user.tenant,version:dossier.version};
  };
  const authorized=await tenantWork(req.accountId,async(db,store,user)=>{
   const next=await authorize(store,user);
   next.generate=await budget(db,user.tenant,store,req.accountId,next.modelId);
   return next;
  });
  let result;
  try{result=await contextModel({question:input.question,items:previewContextFromExcerpts(input.excerpts),editable:false,modelId:authorized.modelId},authorized.generate);}
  catch(error){if([403,409,429].includes(error?.status))throw error;fail('La lecture des extraits est indisponible. Rien n’a été enregistré dans le dossier.',503);}
  await tenantWork(req.accountId,async(_db,store,user)=>{
   if(hash(JSON.stringify(await authorize(store,user)))!==hash(JSON.stringify(authorized)))fail('Le dossier ou vos droits ont changé. Relancez la lecture.',409);
  });
  res.json(readChatAttachmentAnswer(result,input.excerpts));
 });
 app.post('/api/chat/context',async(req,res)=>{
  const question=text(req.body?.question,1000),refs=contextRefs(req.body?.context);
  const getContext=async(store,user)=>{
   if(req.body?.plan===true)requireRole(user,['admin','manager']);
   const model=selectChatModel(await requireEnabled(store,user,realCabinetAllowed),req.body?.modelId);
   const items=await Promise.all(refs.map(async ref=>{
    const row=await checkAccess(store,user,ref.id,ref.kind==='card'?'cards':'sources');
    const dossier=await checkAccess(store,user,row.client);
    await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
    if(dossier.dataScope==='real')await requireEnabled(store,user,realCabinetAllowed,dossier);
    if(row.version!==ref.version||row.deleted||ref.kind==='card'&&(row.status!=='published'||row.invalidated))fail('Cet élément a été modifié. Ajoutez-le de nouveau.',409);
    if(ref.kind==='source'&&user.role==='reader'&&!(await store.list('cards',user.tenant)).some(card=>
        card.client===row.client&&card.status==='published'&&!card.invalidated&&card.sourceIds.includes(row.id)))fail('Source non publiée.',404);
    return {...ref,name:row.title??row.name,text:row.content??row.text,authorId:row.authorId};
   }));
   const editable=req.body?.edit===true&&items.length===1&&items[0].kind==='source'&&
    (['admin','manager'].includes(user.role)||user.role==='contributor'&&items[0].authorId===user.id);
   return {items,editable,modelId:model};
  };
  const prepared=await tenantWork(req.accountId,async(db,store,user)=>{
   const context=await getContext(store,user);
   context.generate=await budget(db,user.tenant,store,req.accountId,context.modelId);
   return context;
  });
  let result;
  try{result=await (req.body?.plan===true?agentModel:contextModel)({question,...prepared},prepared.generate)}
  catch(error){if([403,409,429].includes(error?.status))throw error;fail('L’IA n’a pas pu lire le contexte. Réessayez dans quelques instants.',503)}
  await tenantWork(req.accountId,async(_db,store,user)=>{
   const current=await getContext(store,user);
   if(hash(JSON.stringify(current))!==hash(JSON.stringify(prepared)))fail('Le contexte ou les droits ont changé pendant la demande.',409);
  });
  res.json(result);
 });
 app.post('/api/clients/:id/instruction-suggestion',async(req,res)=>{
  const content=text(req.body.content,INSTRUCTION_LIMIT);
  if(content.length<20)fail('Saisissez une consigne d’au moins 20 caractères.');
  const getModel=async(store,user)=>{
   requireRole(user,['admin','manager','contributor']);
   const dossier=await checkAccess(store,user,req.params.id);
   await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
   if(dossier.dataScope==='fictional'&&req.body?.fictionalConsent!==true)fail('Confirmez l’usage de données fictives.');
   if(dossier.dataScope==='real'&&req.body?.processingConsent!==true)fail('Confirmez l’envoi de cette consigne au service IA.');
   return (await requireEnabled(store,user,realCabinetAllowed,dossier)).model;
  };
  const {modelId,generate}=await tenantWork(req.accountId,async(db,store,user)=>{
   const id=await getModel(store,user);
   return {modelId:id,generate:await budget(db,user.tenant,store,req.accountId,id)};
  });
  let result;
  try{result=await instructionModel({content,modelId},generate)}
  catch(error){if([403,409,429].includes(error?.status))throw error;fail('Le classement par IA est indisponible. La proposition locale reste disponible.',503)}
  await tenantWork(req.accountId,async(_db,store,user)=>{await getModel(store,user)});
  res.json(result);
 });
 app.patch('/api/ai/settings',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
  requireRole(user,['admin']);if(typeof req.body.enabled!=='boolean')fail('Choisissez l’état des essais IA.');
  if(req.body.model!==undefined&&!isAiModel(req.body.model))fail('Choisissez un modèle proposé dans les paramètres IA.');
  if(req.body.enabled&&(!aiAvailable()||req.body.processorAcknowledged!==true))fail('Confirmez les informations de traitement avant d’activer l’IA.');
  const old=(await store.list('ai-settings',user.tenant))[0],data={enabled:req.body.enabled,pausedAll:!req.body.enabled,model:req.body.model??(isAiModel(old?.model)?old.model:activeAiModels()[0].id),processor:aiProcessor(),acknowledgedBy:user.id,acknowledgedAt:new Date().toISOString(),policy:PROMPT_VERSION};
  if(old)await store.update(old,old.version,data);else await store.put('ai-settings',user.tenant,null,data);
  await store.audit(user,req.body.enabled?'IA du cabinet activée':'Mode documentaire · modèle IA configuré',data.model);return aiState(store,user,realCabinetAllowed);
 })));
 for(const [route,purpose] of [['generate','draft'],['questions','question'],['followup-ai','followup'],['transcribe','transcribe']])app.post('/api/clients/:id/'+route,async(req,res,next)=>{
  if(req.body.engine&&!['ai','documentary'].includes(req.body.engine))fail('Mode de préparation inconnu.');
  if(req.body.engine!=='ai')return next();
  const question=purpose==='question'?text(req.body.question,1000):'',audio=purpose==='transcribe'?validateAudio(req.body):undefined;
  const prepared=await tenantWork(req.accountId,async(db,store,user)=>{
   if(purpose!=='question')requireRole(user,['admin','manager','contributor']);
   const dossier=await checkAccess(store,user,req.params.id);
   await requireDossierFeatures(store,user,dossier,realCabinetAllowed);
   const settings=await requireEnabled(store,user,realCabinetAllowed,dossier);
   const modelId=purpose==='transcribe'?activeAiModels()[0].id:settings.model;
   const items=await context(store,user,req.params.id,purpose),fingerprint=hash(JSON.stringify({items,question,purpose,audioHash:audio?hash(audio):null,user:user.id,model:modelId,prompt:PROMPT_VERSION}));
   const previous=(await store.list('ai-runs',user.tenant)).find(r=>r.fingerprint===fingerprint&&(r.status==='completed'&&purpose!=='transcribe'||r.status==='pending'&&Date.now()-Date.parse(r.created)<60000));
   if(previous?.status==='completed'&&purpose==='followup'&&previous.result)return{cached:previous.result};
   if(previous)fail('Cette demande IA a déjà été préparée ou est en cours. Actualisez et consultez les éléments du dossier.',409);
   if(purpose==='draft'&&(await store.list('cards',user.tenant)).some(c=>c.inputHash===fingerprint&&!c.invalidated))fail('Ces sources ont déjà été préparées avec l’IA. Relisez les brouillons existants.',409);
   const generate=await budget(db,user.tenant,store,req.accountId,modelId);
   const run=await store.put('ai-runs',user.tenant,req.params.id,{purpose,fingerprint,status:'pending',model:modelId,prompt:PROMPT_VERSION,authorId:user.id,reservedUsd:0.02});
   return {items,run,generate};
  });
  if(prepared.cached){res.json(prepared.cached);return}
  let generated;
  try{generated=await model({purpose,items:prepared.items,question,audio,modelId:prepared.run.model},prepared.generate)}catch(error){
   await tenantWork(req.accountId,async(db,store,user)=>{const r=await store.get(prepared.run.id,'ai-runs',user.tenant);if(r)await store.update(r,r.version,{...payload(r),status:'failed',reason:'provider-unavailable'})}).catch(()=>{});
   if(error?.status===429)throw error;
   fail('Le service IA n’a pas répondu correctement. Aucun résultat n’a été enregistré. Réessayez ou choisissez le mode documentaire.',503);
  }
  try{
   const result=await tenantWork(req.accountId,async(db,store,user)=>{
    if(purpose!=='question')requireRole(user,['admin','manager','contributor']);const dossier=await checkAccess(store,user,req.params.id);await requireDossierFeatures(store,user,dossier,realCabinetAllowed);await requireEnabled(store,user,realCabinetAllowed,dossier);
    const current=await context(store,user,req.params.id,purpose);
    if(hash(JSON.stringify(current))!==hash(JSON.stringify(prepared.items)))fail('Les sources ou leurs droits ont changé pendant la demande IA. Résultat écarté ; actualisez puis relancez.',409);
    let result;
    if(purpose==='draft'){
     const valid=validateDraft(generated.output,current),cards=[];
     for(const c of valid.cards)cards.push(await store.put('cards',user.tenant,req.params.id,{title:c.title,category:c.category,content:c.summary,sourceIds:[...new Set(c.evidence.map(e=>e.id))],evidence:c.evidence,inputHash:prepared.run.fingerprint,status:'draft',authorId:user.id,author:user.name,generated:true,history:[],invalidated:false,engine:'ai',model:prepared.run.model}));
     const points=await store.list('points',user.tenant);for(const title of valid.missing)if(!points.some(p=>p.client===req.params.id&&p.title===title))await store.put('points',user.tenant,req.params.id,{title,owner:'À attribuer',due:null,status:'open',engine:'ai'});
     result={cards,missing:valid.missing,engine:'ai'};
    }else if(purpose==='transcribe')result=validateTranscript(generated.output);else if(purpose==='followup')result={...validateFollowups(generated.output,current),engine:'ai'};else result=await store.put('questions',user.tenant,req.params.id,{question,...validateAnswer(generated.output,current),authorId:user.id,model:prepared.run.model});
    const run=await store.get(prepared.run.id,'ai-runs',user.tenant);await store.update(run,run.version,{...payload(run),status:'completed',...(purpose==='followup'?{result}:{}),usage:generated.usage,generationId:generated.generationId});
    await store.audit(user,purpose==='draft'?'Brouillons IA proposés':purpose==='followup'?'Questions complémentaires IA proposées':purpose==='transcribe'?'Extrait transcrit':'Passages sélectionnés par IA',req.params.id);return result;
   });res.json(result);
  }catch(e){await tenantWork(req.accountId,async(db,store,user)=>{const r=await store.get(prepared.run.id,'ai-runs',user.tenant);if(r)await store.update(r,r.version,{...payload(r),status:'discarded',reason:'validation-or-context'})}).catch(()=>{});throw e}
 });
}
