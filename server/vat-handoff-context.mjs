import {checkAccess,fail} from './cloud-store.mjs';

const parisDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'});
const openCampaigns=new Set(['collecte','revue','prête']);
const archivedStatuses=new Set(['archived','archivé','archivée']);
const validId=value=>typeof value==='string'&&/^[a-zA-Z0-9._:-]{1,120}$/.test(value);
const versioned=value=>Number.isSafeInteger(value)&&value>=1;
const label=(value,max=200)=>typeof value==='string'?value.trim().slice(0,max)||null:null;
function calendarDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const at=Date.parse(value);
 return Number.isFinite(at)&&new Date(at).toISOString().slice(0,10)===value?value:null;
}
const inaccessible=()=>fail('Reprise TVA introuvable ou non accessible.',404);
const maxEvidence=8;

// A server-verified read for the existing dossier UI. Do not spread DB records,
// fetch document bodies for presentation, claim a historical card version, call
// an AI processor, or persist the result. Consumers resolve the typed references
// through the usual proof controls with their current authorization.
export async function vatHandoffContext(store,user,{clientId,campaignId,planId,today=parisDate.format(new Date())},authorize){
 if(![clientId,campaignId,planId].every(validId))fail('Choisissez précisément la reprise TVA.',400);
 const dossier=await checkAccess(store,user,clientId);
 if(dossier.id!==clientId||archivedStatuses.has(String(dossier.status??'').toLowerCase()))inaccessible();
 const campaign=await store.get(campaignId,'campaigns',user.tenant);
 const plan=await store.get(planId,'handover-plans',user.tenant);
 const scoped=row=>row?.tenant===user.tenant&&row.client===clientId;
 if(campaign?.id!==campaignId||campaign.tenant!==user.tenant||!Array.isArray(campaign.clientIds)||!campaign.clientIds.includes(clientId)||
    !scoped(plan)||plan.id!==planId||plan.campaignId!==campaignId||!versioned(plan.version)||
    !plan.vat||typeof plan.vat!=='object'||Array.isArray(plan.vat))inaccessible();
 await authorize(store,user,dossier);
 // An overlong historical label has no exact supported identity. Never truncate two saved
 // periods to the same key before projecting their personal comparison.
 const period=typeof plan.vat.period==='string'&&plan.vat.period.trim().length<=80?label(plan.vat.period,80):null;
 const result={contract:'vat-handoff-v1',clientId,campaignId,planId,planVersion:plan.version,period,
  status:'closed',owner:null,deadline:null,blocker:null,missingDocuments:null,nextStep:null,evidence:[]};
 if(!openCampaigns.has(campaign.status)||plan.vat.completed===true)return result;
 result.status='open';
 const deadline=calendarDate(plan.vat.deadline);
 const blocker=label(plan.blocker,1000);
 const missingDocuments=plan.vat.documentStatus!=='received'?label(plan.vat.missingDocuments,1000):null;
 const storedAction=label(plan.nextAction,600);
 const covers=(await store.list('vat-covers',user.tenant)).filter(row=>scoped(row)&&row.campaignId===campaignId&&row.planId===planId);
 const day=calendarDate(today)??parisDate.format(new Date());
 const active=covers.filter(row=>!row.returnedAt&&calendarDate(row.start)&&calendarDate(row.end)&&row.start<=day&&day<=row.end);
 // No fallback to a former titular when the cover is ambiguous or its replacement
 // lost access. Show that the current assignment needs clarification instead.
 const ownerKind=active.length===1?'replacement':'plan';
 const ownerId=active.length===0?plan.ownerId:active.length===1&&active[0].ownerId===plan.ownerId&&
  active[0].replacementId!==plan.ownerId?active[0].replacementId:null;
 if(validId(ownerId)){
  const member=await store.member(ownerId,user.tenant);
  if(member?.id===ownerId&&member.tenant===user.tenant&&member.active===true&&
     (member.role==='admin'||Array.isArray(member.access)&&member.access.includes(clientId))&&label(member.name,120)){
   result.owner={name:label(member.name,120),kind:ownerKind};
  }
 }
 Object.assign(result,{deadline,blocker,missingDocuments});
 result.nextStep=blocker?{kind:'resolve-blocker',text:'Vérifier et lever le blocage indiqué.'}:
  missingDocuments||['expected','review'].includes(plan.vat.documentStatus)?{kind:'review-documents',text:'Vérifier les pièces attendues avant de poursuivre.'}:
  !result.owner?{kind:'clarify-owner',text:'Vérifier qui reprend cette passation.'}:
  storedAction?{kind:'recorded',text:storedAction}:{kind:'clarify-next-action',text:'Préciser la prochaine action avec le responsable.'};

 const refs=[];
 const publishedCard=row=>scoped(row)&&versioned(row.version)&&row.status==='published'&&!row.invalidated;
 const add=(kind,row)=>{
  const title=label(kind==='card'?row.title:row.name,180);
  if(title&&refs.length<maxEvidence&&!refs.some(ref=>ref.kind===kind&&ref.id===row.id))refs.push({kind,id:row.id,version:row.version,title});
 };
 // A plan holds a card ID, not its historical version. Expose only the exact
 // *currently published* version as a link; never a draft or an old quote.
 if(validId(plan.vat.cardId)){
  const card=await store.get(plan.vat.cardId,'cards',user.tenant);
  if(publishedCard(card)&&card.id===plan.vat.cardId)add('card',card);
 }
 const sibling=(await store.list('handover-plans',user.tenant)).some(row=>scoped(row)&&row.campaignId===campaignId&&row.id!==planId);
 const tasks=(await store.list('tasks',user.tenant)).filter(row=>scoped(row)&&row.campaignId===campaignId&&row.done===false);
 const scopedTasks=tasks.filter(task=>{
  if(task.vatFollowUp==null)return !sibling;
  const link=task.vatFollowUp;
  if(link.planId!==planId||!validId(link.coverId)||!validId(link.entryId))return false;
  const matches=covers.filter(cover=>cover.id===link.coverId);
  return matches.length===1&&Array.isArray(matches[0].entries)&&matches[0].entries.filter(entry=>entry?.id===link.entryId).length===1;
 }).slice(0,24);
 const seen=new Set();
 let readerCards;
 for(const task of scopedTasks){
  const candidates=[task.evidence,...(Array.isArray(task.evidenceList)?task.evidenceList.slice(0,8):[])];
  for(const ref of candidates){
   if(refs.length===maxEvidence)break;
   if(!ref||!['card','source'].includes(ref.kind)||!validId(ref.id)||!versioned(ref.version))continue;
   const key=JSON.stringify([ref.kind,ref.id,ref.version]);
   if(seen.has(key)||seen.size>=maxEvidence*3)continue;
   seen.add(key);
   const row=await store.get(ref.id,ref.kind==='card'?'cards':'sources',user.tenant);
   if(!scoped(row)||row.id!==ref.id||row.version!==ref.version)continue;
   if(ref.kind==='card'){
    if(publishedCard(row))add('card',row);
    continue;
   }
   if(row.deleted||row.status!=='ready')continue;
   if(user.role==='reader'){
    readerCards??=(await store.list('cards',user.tenant)).filter(publishedCard);
    if(!readerCards.some(card=>Array.isArray(card.sourceIds)&&card.sourceIds.includes(row.id)&&card.sourceVersions&&
      Object.hasOwn(card.sourceVersions,row.id)&&card.sourceVersions[row.id]===row.version))continue;
   }
   add('source',row);
  }
 }
 result.evidence=refs;
 return result;
}
