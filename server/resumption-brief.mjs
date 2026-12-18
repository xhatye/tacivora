import {checkAccess,fail} from './cloud-store.mjs';
import {readVatPeriodReview,confirmVatPeriodReview} from './vat-period-review.mjs';
import {callGatewayText} from './grounded-ai.mjs';
import {callDirectGemini,usesDirectGemini} from './gemini-provider.mjs';

const MAX_FACTS=24, MAX_RESULTS=5;
const parisDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'});
const kinds=['blocker','deadline','missing-documents','task','journal','next-action'];
const urgency=['overdue','today','within-week','later','unknown'];
const textPresent=value=>typeof value==='string'&&value.trim().length>0;
const recordID=value=>typeof value==='string'&&/^[a-zA-Z0-9._:-]{1,120}$/.test(value);
const validVersion=value=>Number.isSafeInteger(value)&&value>=1;
// Fold in the reviewed Edge release profile; an explicit false runtime setting can always stop it.
export const resumptionBriefEnabled=()=>{
 const explicit=process.env.TACIVORA_RESUMPTION_AI_ENABLED;
 if(explicit!==undefined)return explicit==='true';
 return typeof __TACIVORA_RESUMPTION_AI_RELEASE__==='boolean'&&__TACIVORA_RESUMPTION_AI_RELEASE__;
};

function urgencyBucket(value,today){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return 'unknown';
 const at=Date.parse(value);
 if(!Number.isFinite(at)||new Date(at).toISOString().slice(0,10)!==value)return 'unknown';
 const days=(at-Date.parse(today))/86400000;
 return days<0?'overdue':days===0?'today':days<=7?'within-week':'later';
}

// Records and text stay on this server. Only a fixed category and a relative
// urgency band per candidate are given to the existing approved AI processor.
export async function resumptionBriefFacts(store,user,{client,campaignId,planId,today=parisDate.format(new Date())}){
 const campaign=await store.get(campaignId,'campaigns',user.tenant);
 const plan=await store.get(planId,'handover-plans',user.tenant);
 if(campaign?.tenant!==user.tenant||!campaign.clientIds?.includes(client)||
    plan?.tenant!==user.tenant||plan.client!==client||plan.campaignId!==campaignId||!plan.vat||
    !validVersion(plan.version))fail('Reprise TVA introuvable ou non accessible.',404);
 if(!['collecte','revue','prête'].includes(campaign.status)||plan.vat.completed===true)return [];
 const facts=[];
 const add=(kind,row,due,entryId)=>{
  if(!recordID(row.id)||!validVersion(row.version))return;
  facts.push({ref:{kind,id:row.id,version:row.version,...(entryId?{entryId}:{})},urgency:urgencyBucket(due,today)});
 };
 if(textPresent(plan.blocker))add('blocker',plan,plan.due??plan.vat.deadline);
 if(urgencyBucket(plan.vat.deadline,today)!=='unknown')add('deadline',plan,plan.vat.deadline);
 if(textPresent(plan.vat.missingDocuments)&&plan.vat.documentStatus!=='received')add('missing-documents',plan,plan.vat.deadline);
 if(textPresent(plan.nextAction))add('next-action',plan,plan.due??plan.vat.deadline);
 const scoped=row=>row.tenant===user.tenant&&row.client===client&&row.campaignId===campaignId;
 // Unlinked campaign tasks must not be assigned to an arbitrary plan when
 // multiple plans share the same dossier and period.
 const ambiguousPlan=(await store.list('handover-plans',user.tenant)).some(row=>scoped(row)&&row.id!==planId);
 const tasks=(await store.list('tasks',user.tenant)).filter(row=>scoped(row)&&
  (row.vatFollowUp?row.vatFollowUp.planId===planId:!ambiguousPlan));
 const linked=new Set(tasks.filter(t=>t.vatFollowUp).map(t=>JSON.stringify([t.vatFollowUp.coverId,t.vatFollowUp.entryId])));
 for(const task of tasks)if(task.done===false&&textPresent(task.title))add('task',task,task.due);
 for(const cover of await store.list('vat-covers',user.tenant)){
  if(!scoped(cover)||cover.planId!==planId||!Array.isArray(cover.entries))continue;
  for(const entry of cover.entries)if(entry.done===false&&recordID(entry.id)&&textPresent(entry.text)&&
    !linked.has(JSON.stringify([cover.id,entry.id])))add('journal',cover,plan.vat.deadline,entry.id);
 }
 return facts.sort((a,b)=>urgency.indexOf(a.urgency)-urgency.indexOf(b.urgency)||
  kinds.indexOf(a.ref.kind)-kinds.indexOf(b.ref.kind)||a.ref.id.localeCompare(b.ref.id,'en')||
  (a.ref.entryId??'').localeCompare(b.ref.entryId??'','en')).slice(0,MAX_FACTS);
}

export async function rankResumptionBrief({facts,modelId},generate=usesDirectGemini()?callDirectGemini:callGatewayText){
 if(!facts.length)return [];
 const count=Math.min(facts.length,MAX_RESULTS);
 const schema={type:'object',properties:{order:{type:'array',items:{type:'integer'},maxItems:count}},
  required:['order'],additionalProperties:false};
 const {output}=await generate({modelId,schema,maxOutputTokens:250,
  system:'Tu priorises pour un cabinet comptable des catégories de faits existants pour une reprise de dossier. Classe les faits selon ce qui bloque et ce qui approche de son échéance. Retourne exactement le nombre demandé sous forme d’indices distincts par ordre de priorité. Ne propose aucune action, aucun texte, aucune information supplémentaire.',
  prompt:JSON.stringify({count,facts:facts.map(({ref,urgency},index)=>({index,kind:ref.kind,urgency}))})
 });
 const order=output?.order;
 if(!output||Object.keys(output).length!==1||!Array.isArray(order)||order.length!==count||new Set(order).size!==order.length||
    order.some(i=>!Number.isInteger(i)||i<0||i>=facts.length))fail('Classement IA invalide.',502);
 return order;
}

export function registerResumptionBrief(app,{tenantWork,enable=resumptionBriefEnabled,requireAi,requireContext,reserve,rank=rankResumptionBrief}){
 app.get('/api/clients/:id/resumption-brief',async(req,res)=>{
  const {campaignId,planId}=req.query??{};
  res.set('Cache-Control','private, no-store');
  return res.json(await tenantWork(req.accountId,async(_db,store,user)=>readVatPeriodReview(store,user,
   {clientId:req.params.id,campaignId,planId},requireContext)));
 });
 app.put('/api/clients/:id/resumption-brief',async(req,res)=>{
  const {campaignId,planId}=req.body??{};
  res.set('Cache-Control','private, no-store');
  return res.json(await tenantWork(req.accountId,async(_db,store,user)=>confirmVatPeriodReview(store,user,
   {clientId:req.params.id,campaignId,planId},req.body,requireContext)));
 });
 app.post('/api/clients/:id/resumption-brief',async(req,res)=>{
  const {campaignId,planId,processingConsent}=req.body??{};
  if(!recordID(campaignId)||!recordID(planId)||!recordID(req.params.id))fail('Choisissez précisément la reprise TVA.',400);
  const scope={client:req.params.id,campaignId,planId};
  const getContext=async(store,user)=>{
   const dossier=await checkAccess(store,user,scope.client);
   if(!enable())fail('Le classement IA du brief n’est pas encore disponible.',503);
   if(processingConsent!==true)fail('Confirmez l’envoi à l’IA des seules catégories et priorités.',400);
   const {model:modelId}=await requireAi(store,user,dossier);
   return {modelId,facts:await resumptionBriefFacts(store,user,scope)};
  };
  const prepared=await tenantWork(req.accountId,async(db,store,user)=>{
   const context=await getContext(store,user);
   if(context.facts.length)context.generate=await reserve(db,user.tenant,store,req.accountId,context.modelId);
   return context;
  });
  if(!prepared.facts.length)return res.json({engine:'none',order:[]});
  let order;
  try{order=await rank(prepared,prepared.generate)}
  catch(e){if(e?.status===502||e?.status===429)throw e;fail('Le classement IA est indisponible. Le brief reste consultable.',503)}
  await tenantWork(req.accountId,async(_db,store,user)=>{
   const current=await getContext(store,user);
   if(JSON.stringify(prepared)!==JSON.stringify(current))fail('La reprise ou vos accès ont changé. Actualisez le brief.',409);
  });
  return res.json({engine:'ai',order:order.map(index=>prepared.facts[index].ref)});
 });
}

