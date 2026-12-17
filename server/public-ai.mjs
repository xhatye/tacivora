import {answerPublicCapabilities} from './public-capabilities.mjs';
import {publicCapabilities} from '../shared/public-capabilities.mjs';
import {planAgent} from './agent-planner.mjs';
import {ontologyInput,ontologySnapshot} from '../shared/handover-ontology.mjs';
import {interpretOntology} from './ontology-model.mjs';
import seed from '../src/demo-seed.json' with {type:'json'};
import {demoReferenceDocuments} from '../src/demo-documents.ts';
import {fail,text} from './cloud-store.mjs';
import {callGroundedModel,validateAnswer} from './grounded-ai.mjs';
import {aiAvailable} from './ai-routes.mjs';
import {callDirectGemini,directGeminiModels,usesDirectGemini} from './gemini-provider.mjs';
import {gemmaModel} from '../shared/workers-ai-models.mjs';
import {vatDraftExamples} from '../shared/vat-draft-examples.mjs';
import {validateAudio,validateTranscript} from './voice-input.mjs';
import {organizeWithModel} from './instruction-ai.mjs';
import {answerWithContext,contextRefs} from './context-chat.mjs';
import {PUBLIC_AI_DAILY,PUBLIC_AI_MONTHLY,PUBLIC_AI_KEYS,publicAiWindows} from './ai-usage.mjs';
import {INSTRUCTION_LIMIT} from './generated/instruction.mjs';

// These fixed standalone product questions do not require a fictitious
// cabinet, document selection, or an actionable plan.
const quickHelpQuestions=new Set([
 'a quoi sert tacivora',
 'comment utiliser la demo',
 'comment utiliser cette demonstration',
 'que puis-je faire dans cette demo',
 'what is tacivora',
 'how do i use this demo',
 'bonjour. en une phrase, a quoi sert tacivora dans ce cabinet fictif ? ne propose aucune action',
]);
const quickHelpFields=new Set(['persona','scope','question','context','uploads','history']);
const quickHelpTopics=Object.freeze(['documentary','demo']);
const quickHelpParagraphs=new Set(quickHelpTopics.map(topic=>publicCapabilities[topic]));
function isQuickHelp(body,input){
 if(body.scope!=='@cabinet'||input.scope!==null||input.context.length||input.uploads.length||input.history.length||
  Object.keys(body).some(key=>!quickHelpFields.has(key)))return false;
 const normalized=input.question.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/\s+/g,' ').replace(/[?.!]+$/,'').trim();
 return quickHelpQuestions.has(normalized);
}

function publicInput(value,max){
 const input=text(value,max);
 if(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(input)||/\b(?:[A-Z]{2}\d{2}(?:[\s-]?[A-Z0-9]){11,30}|(?:\d[\s-]?){13,19})\b/i.test(input)){
  fail('Retirez les coordonnées ou données financières de votre message avant de l’envoyer.',400);
 }
 return input;
}
async function prepareVatExample(example){
 if(!directGeminiModels().some(model=>model.id===gemmaModel.id))fail('Le modèle de la démonstration est indisponible.',503);
 const plan=example===vatDraftExamples.plan;
 const fields={action:'Prochaine action',documents:'Pièces à réclamer',watch:'Point de vigilance'};
 const item={type:'object',properties:{suggestion:{type:'string'},quote:{type:'string'}},required:['suggestion','quote'],additionalProperties:false};
 const planSchema={type:'object',properties:Object.fromEntries(Object.keys(fields).map(key=>[key,item])),
  required:Object.keys(fields),additionalProperties:false};
 const {output}=await callDirectGemini({
  modelId:gemmaModel.id,
  system:'Tu rédiges un exemple pour un cabinet comptable fictif. Rédige uniquement en français. Utilise uniquement le texte fourni. N’ajoute ni délai, ni règle fiscale, ni lien, ni nom. Ne promets aucun envoi. Renvoie le seul texte du brouillon, sans Markdown.',
  prompt:JSON.stringify({demande:example.request,source:example.source}),
  schema:plan?planSchema:{type:'object',properties:{text:{type:'string'}},required:['text'],additionalProperties:false},
  maxOutputTokens:400,
 });
 const draft=plan?Object.entries(fields).map(([key,label])=>{
  const quote=typeof output?.[key]?.quote==='string'?output[key].quote.trim().replace(/^[«“"]\s*|\s*[»”"]$/g,''):'';
  const suggestion=output?.[key]?.suggestion;
  return quote.length>=12&&example.source.includes(quote)&&typeof suggestion==='string'&&suggestion.trim()&&suggestion.length<=280
   ?label+' · '+suggestion.trim()+'\nSource · « '+quote+' »'
   :label+' · À confirmer';
 }).join('\n\n'):text(output?.text,1200);
 if(/\d|https?:|\bwww\./iu.test(draft))throw new Error('Précision absente de la source fictive');
 return {text:draft,model:gemmaModel.label,engine:'ai'};
}

export function registerPublicAi(app,{limited,reserveQuota,siteModel=answerPublicCapabilities,ontologyModel=interpretOntology,dossierModel=callGroundedModel,vatDraftModel=prepareVatExample,instructionModel=organizeWithModel,contextModel=answerWithContext,agentModel=planAgent,available=aiAvailable}){
 function requireAvailable(){if(!available())fail('L’assistant IA est momentanément indisponible.',503)}
 const connectionQuotas={
  general:'La limite quotidienne de l’assistant public et des brouillons TVA est atteinte.',
  dossier:'La limite quotidienne de réponses IA dans la démo est atteinte.',
  voice:'La limite quotidienne de dictées dans la démo est atteinte.',
 };
 async function reserve(req,quota='general'){
  const ip=req.headers['x-tacivora-client-ip']||req.socket.remoteAddress||'unknown';
  if(reserveQuota)return reserveQuota(ip,quota);
  for(const window of publicAiWindows(ip))await limited(window.key,window.limit,
   Math.max(1,Math.ceil((Date.parse(window.resetAt)-Date.now())/1000)),
   window.kind==='daily'?'La limite quotidienne d’utilisation de l’IA est atteinte.':'La limite hebdomadaire d’utilisation de l’IA est atteinte.');
  await limited(PUBLIC_AI_KEYS[quota]+':'+ip,PUBLIC_AI_DAILY,86400,connectionQuotas[quota]);
  const now=new Date();
  const month=now.toISOString().slice(0,7);
  const end=Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1);
  await limited('public-ai-month:'+month,PUBLIC_AI_MONTHLY,Math.ceil((end-now.getTime())/1000),'La limite mensuelle des essais IA publics est atteinte.');
 }
 app.get('/api/public/assistant',(_req,res)=>res.json({available:available()}));
 app.post('/api/public/assistant',async(req,res)=>{
  requireAvailable();
  const question=publicInput(req.body?.question,600);
  const history=Array.isArray(req.body?.history)?req.body.history.slice(-3).map(item=>({
   question:publicInput(item?.question,600),answer:publicInput(item?.answer,1800),
  })):[];
  await reserve(req);
  try{res.json(await siteModel({question,history,structured:req.body?.structured===true}))}
  catch{fail('L’assistant IA n’a pas pu répondre. Réessayez dans quelques instants.',503)}
 });
 app.post('/api/public/demo-vat-draft',async(req,res)=>{
  const kind=req.body?.kind;
  if(typeof kind!=='string'||!Object.hasOwn(vatDraftExamples,kind)||Object.keys(req.body).length!==1)fail('Choisissez un brouillon de l’exercice fictif.',400);
  requireAvailable();
  await reserve(req);
  try{res.json(await vatDraftModel(vatDraftExamples[kind]))}
  catch{fail('Le brouillon IA est momentanément indisponible.',503)}
 });
 app.post('/api/public/demo-transcribe',async(req,res)=>{
  const body=req.body??{};
  if(Object.keys(body).some(key=>key!=='audio'&&key!=='audioConsent'))fail('Envoyez uniquement l’extrait et votre confirmation.',400);
  const audio=validateAudio(body);
  requireAvailable();
  await reserve(req,'voice');
  let generated;
  try{generated=await dossierModel({purpose:'transcribe',items:[],audio})}
  catch{fail('La transcription est momentanément indisponible. Votre extrait reste disponible pour réessayer.',503)}
  if(typeof generated?.output?.transcript!=='string'||!generated.output.transcript.trim())fail('Aucune parole n’a été reconnue. Vérifiez l’extrait ou réenregistrez-le.',422);
  res.json(validateTranscript(generated.output));
 });
 app.post('/api/public/demo-instruction',async(req,res)=>{
  const {persona,client,fictionalConsent}=req.body??{};
  const user=seed.users.find(user=>user.active&&user.demo&&user.id===persona&&user.tenant==='demo-conseil');
  if(!user?.access.includes(client))fail('Dossier de démonstration inaccessible.',404);
  if(user.role==='reader')fail('Votre rôle ne permet pas cette action.',403);
  if(fictionalConsent!==true)fail('Confirmez que la consigne contient uniquement des informations fictives.');
  const content=publicInput(req.body.content,INSTRUCTION_LIMIT);
  if(content.length<20)fail('Saisissez une consigne d’au moins 20 caractères.');
  requireAvailable();
  await reserve(req,'dossier');
  try{res.json(await instructionModel({content}))}
  catch{fail('Le classement par IA est indisponible. La proposition locale reste disponible.',503)}
 });
 app.post('/api/public/demo-answer',async(req,res)=>{
  requireAvailable();
  const user=seed.users.find(user=>user.active&&user.demo&&user.id===req.body?.persona&&user.tenant==='demo-conseil');
  const client=req.body?.client;
  if(!user?.access.includes(client))fail('Dossier de démonstration inaccessible.',404);
  const question=publicInput(req.body?.question,1000);
  const items=seed.cards.filter(card=>card.tenant===user.tenant&&card.client===client&&card.status==='published'&&!card.invalidated)
   .map(card=>({id:card.id,title:card.title,text:card.content,version:card.version,sourceIds:card.sourceIds}));
  if(!items.length)fail('Ce dossier fictif ne contient aucune fiche validée à interroger.',400);
  await reserve(req,'dossier');
  try{
   const generated=await dossierModel({purpose:'question',items,question});
   res.json(validateAnswer(generated.output,items));
  }catch{fail('La recherche par IA n’a pas pu répondre. Réessayez dans quelques instants.',503)}
 });
 app.post('/api/public/demo-ontology-chat',async(req,res)=>{
  requireAvailable();
  const user=seed.users.find(user=>user.active&&user.demo&&user.id===req.body?.persona&&user.tenant==='demo-conseil');
  if(!user)fail('Profil de démonstration introuvable.',403);
  const input=ontologyInput({...req.body,question:publicInput(req.body?.question,2000)});
  if(input.uploads.length)fail('Utilisez les documents proposés dans cette démonstration.');
  for(const t of input.history)publicInput(t.text,5000);
  if(isQuickHelp(req.body,input)){
   await reserve(req,'dossier');
   try{
    const reply=await siteModel({question:input.question,history:[],topicScope:quickHelpTopics});
    const paragraphs=Array.isArray(reply?.paragraphs)?reply.paragraphs.filter(p=>quickHelpParagraphs.has(p)):[];
    if(reply?.engine!=='ai'||paragraphs.length<1||paragraphs.length>2)throw Error('Unapproved product help response');
    return res.json({engine:'ai',answer:paragraphs.join('\n\n'),questions:[],actions:[],references:[]});
   }catch(error){console.error('demo-product-help-failed',error.name,error.status??0);
    fail('L’aide IA de la démo est momentanément indisponible. Aucune modification n’a été enregistrée.',503);
   }
  }
  const store={list:async(kind,tenant)=>(kind==='sources'?[...seed.sources,...demoReferenceDocuments]:seed[kind]??[]).filter(r=>r.tenant===tenant),
   portfolioMembers:async tenant=>seed.users.filter(u=>u.tenant===tenant)};
  const snapshot=await ontologySnapshot(store,user,{scope:input.scope,projectSharedCampaigns:true});
  await reserve(req,'dossier');
  try{res.json(await ontologyModel({snapshot,input,demo:true}))}
  catch(e){console.error('demo-ontology-inference-failed',e.name,e.status??0);
   if(e.name==='TimeoutError')fail('L’IA de démo a mis trop de temps à répondre. Aucune modification n’a été enregistrée. Réessayez avec une demande plus courte.',503);
   if(e.status)throw e;fail('L’IA n’a pas pu préparer une réponse fiable. Réessayez.',503)
  }
 });
 app.post('/api/public/demo-context-chat',async(req,res)=>{
  requireAvailable();
  const user=seed.users.find(user=>user.active&&user.demo&&user.id===req.body?.persona&&user.tenant==='demo-conseil');
  const question=publicInput(req.body?.question,1000);
  const refs=contextRefs(req.body?.context);
  if(req.body?.plan===true&&!['admin','manager'].includes(user?.role))fail('Un responsable doit préparer cette reprise.',403);
  const visibleCards=seed.cards.filter(row=>row.tenant===user?.tenant&&user.access.includes(row.client)&&row.status==='published'&&!row.invalidated);
  const items=refs.map(ref=>{
   const row=(ref.kind==='card'?visibleCards:[...seed.sources,...demoReferenceDocuments]).find(row=>row.id===ref.id);
   if(!row||!user?.access.includes(row.client)||row.tenant!==user.tenant||row.version!==ref.version||row.deleted||
      ref.kind==='source'&&user.role==='reader'&&!visibleCards.some(card=>card.sourceIds.includes(row.id)))fail('Contexte fictif indisponible ou modifié.',409);
   return {...ref,name:row.title??row.name,text:row.content??row.text,authorId:row.authorId};
  });
  const editable=req.body?.edit===true&&items.length===1&&items[0].kind==='source'&&
    (['admin','manager'].includes(user.role)||user.role==='contributor'&&items[0].authorId===user.id);
  await reserve(req,'dossier');
  try{res.json(await (req.body?.plan===true?agentModel:contextModel)({question,items,editable}))}
  catch{fail('L’IA n’a pas pu lire le contexte. Réessayez dans quelques instants.',503)}
 });
}

