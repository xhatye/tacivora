export const handoverDraftTopics=Object.freeze({
 workflow:'Procédure',owner:'Responsable',deadline:'Échéance',tool:'Outil',blocker:'Blocage',evidence:'Justificatif',
});
export const MAX_CUSTOM_HANDOVER_QUESTIONS=3;
export const CUSTOM_HANDOVER_QUESTION_LIMIT=160;
export const CUSTOM_HANDOVER_ANSWER_LIMIT=400;
const questions=Object.freeze({
 workflow:'Quelles étapes suivre ?',owner:'Qui reprend ce travail ?',deadline:'Quelle échéance a été confirmée ?',
 tool:'Dans quel outil effectuer le travail ?',blocker:'Reste-t-il un blocage à traiter ?',evidence:'Où trouver le justificatif ?',
});
const title='Note de passation (brouillon)';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const recordId=value=>typeof value==='string'&&/^[a-zA-Z0-9._:-]{1,120}$/.test(value);
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value);
const topic=value=>typeof value==='string'&&Object.hasOwn(handoverDraftTopics,value);
const onlyKeys=(object,keys)=>object&&typeof object==='object'&&!Array.isArray(object)&&Object.keys(object).every(key=>keys.includes(key));
const digest=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
const proofMatches=(row,ref,scope)=>Boolean(row&&ref)&&row.id===ref.id&&row.tenant===scope.tenant&&row.client===scope.client&&row.version===ref.version&&
 (ref.kind==='card'?row.status==='published'&&!row.invalidated:ref.kind==='source'&&row.status==='ready'&&!row.deleted);
const proofError=()=>fail('Un justificatif a changé ou n’est plus accessible. Vérifiez la note avant de l’enregistrer.',409);
function currentQuote(row,ref,scope){
 const content=ref.kind==='card'?row?.content:row?.text;
 if(!proofMatches(row,ref,scope)||typeof content!=='string'||!Number.isSafeInteger(ref.start)||ref.start<0||
    !Number.isSafeInteger(ref.length)||ref.length<12||ref.length>400||ref.start+ref.length>content.length)return null;
 return content.slice(ref.start,ref.start+ref.length);
}

// Keep custom entries separate from the fixed taxonomy and from proof. No
// text inference, URL interpretation, or writes are performed by this parser.
export function validateCustomHandoverQuestion(item){
 const ownKeys=['kind','question','answer'];
 if(!onlyKeys(item,ownKeys)||!ownKeys.every(key=>Object.hasOwn(item,key))||item.kind!=='custom-question'||
    typeof item.question!=='string'||typeof item.answer!=='string'||
    item.question.length>CUSTOM_HANDOVER_QUESTION_LIMIT||item.answer.length>CUSTOM_HANDOVER_ANSWER_LIMIT||
    /[\x00-\x1f\x7f-\x9f\u2028\u2029]/u.test(item.question)||
    /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/u.test(item.answer))return null;
 const question=item.question.trim(),answer=item.answer.trim();
 return question&&answer?{kind:'custom-question',question,answer}:null;
}

export function conversationHandoverDraftText(items,missingFields=[]){
 const sections=items.map(item=>{
  if(item.kind==='custom-question'){
   const custom=validateCustomHandoverQuestion(item);
   if(!custom)fail('Une question personnalisée ou sa réponse est invalide.');
   return 'Question ajoutée : « '+custom.question+' »\nRéponse du collègue (non vérifiée) :\n« '+custom.answer+' »';
  }
  const category=topic(item.topic)?handoverDraftTopics[item.topic]+' · ':'';
  const source=item.kind==='conversation'?'Déclaration du collègue, non vérifiée':
   (item.kind==='card'?'Extrait de la fiche validée':'Extrait du document')+(item.sourceTitle?' « '+item.sourceTitle+' »':'')+' (v'+item.version+')';
  return category+source+' :\n« '+item.quote+' »';
 });
 const missing=missingFields.map(field=>questions[field]).filter(Boolean);
 return ['Extraits retenus pour préparer la passation',...sections,...(missing.length?['À confirmer\n'+missing.map(q=>'• '+q).join('\n')]:[])].join('\n\n');
}

function parse(body){
 if(!onlyKeys(body,['confirmed','captureId','items','missingFields'])||body.confirmed!==true||!uuid(body.captureId))
  fail('Relisez la note et confirmez son enregistrement.');
 if(!Array.isArray(body.items)||!body.items.length||body.items.length>8)fail('Choisissez entre 1 et 8 extraits à conserver.');
 const missing=body.missingFields===undefined?[]:body.missingFields;
 if(!Array.isArray(missing)||missing.length>Object.keys(handoverDraftTopics).length||missing.some(field=>!topic(field)))
  fail('Les informations à confirmer sont invalides.');
 const customQuestions=new Set();
 const items=body.items.map(item=>{
  if(item?.kind==='custom-question'){
   const custom=validateCustomHandoverQuestion(item);
   if(!custom)fail('Une question personnalisée ou sa réponse est invalide.');
   // Normalize only the duplicate-comparison key, not the stored question.
   const key=custom.question.normalize('NFC').toLowerCase();
   if(customQuestions.has(key)||customQuestions.size>=MAX_CUSTOM_HANDOVER_QUESTIONS)
    fail('Conservez au maximum trois questions personnalisées distinctes.');
   customQuestions.add(key);
   return custom;
  }
  if(!onlyKeys(item,item?.kind==='conversation'?['kind','quote','topic']:['kind','quote','topic','id','version'])||
     !['conversation','card','source'].includes(item.kind)||typeof item.quote!=='string'||!item.quote.trim()||
     item.quote.length>400||item.quote.includes('\0')||(item.topic!==undefined&&!topic(item.topic)))
   fail('Un extrait sélectionné est invalide.');
  const row={kind:item.kind,quote:item.quote.trim(),...(item.topic!==undefined?{topic:item.topic}:{})};
  if(item.kind==='conversation')return row;
  if(!recordId(item.id)||!Number.isSafeInteger(item.version)||item.version<1||row.quote.length<12)fail('Un justificatif est invalide.');
  return {...row,id:item.id,version:item.version};
 });
 return {captureId:body.captureId,items,missingFields:Object.keys(handoverDraftTopics).filter(field=>missing.includes(field))};
}

export async function saveConversationHandoverDraft(store,user,service,clientId,body,options){
 const input=parse(body);
 if(user.active!==true||!['admin','manager','contributor'].includes(user.role))fail('Votre rôle ne permet pas cette action.',403);
 if(options?.allowCustomQuestions!==true&&input.items.some(item=>item.kind==='custom-question'))
  fail('Les questions personnalisées ne peuvent pas encore être enregistrées dans cet espace.',403);
 if(!recordId(clientId))fail('Dossier introuvable ou non accessible.',404);
 const dossier=await service.client(clientId);
 if(dossier.id!==clientId||['archived','archivé','archivée'].includes(String(dossier.status??'').toLowerCase()))
  fail('Dossier introuvable ou non accessible.',404);

 // Never trust a client-supplied title, version, or quote. No source body or
 // full pasted conversation is returned or written to the draft metadata.
 const items=[],proofs=[];
 for(const item of input.items){
  if(item.kind==='conversation'||item.kind==='custom-question'){items.push(item);continue;}
  const isCard=item.kind==='card';
  const row=await store.get(item.id,isCard?'cards':'sources',user.tenant);
  const content=isCard?row?.content:row?.text;
  if(!proofMatches(row,item,{tenant:user.tenant,client:clientId})||typeof content!=='string'||!content.includes(item.quote))proofError();
  const sourceTitle=String((isCard?row.title:row.name)??'').trim().slice(0,120);
  items.push({...item,sourceTitle});
  proofs.push({kind:item.kind,id:item.id,version:item.version,start:content.indexOf(item.quote),length:item.quote.length});
 }
 // Keep source proof text in separately permission-checked metadata, never a
 // second copy in the ordinary note body that could outlive source revocation.
 const bodyText=conversationHandoverDraftText(items.filter(item=>item.kind==='conversation'||item.kind==='custom-question'),input.missingFields);
 const content=bodyText+(proofs.length?'\n\nJustificatifs : voir les références vérifiées lors de l’enregistrement.':'');
 const requestHash=await digest({items:input.items,missingFields:input.missingFields});
 const duplicates=(await store.list('cards',user.tenant)).filter(row=>row.tenant===user.tenant&&row.client===clientId&&row.authorId===user.id&&row.captureId===input.captureId);
 const result=card=>({draft:{id:card.id,version:card.version,title:card.title,status:card.status}});
 if(duplicates.length){
  if(duplicates.length!==1||duplicates[0].handoverIntakeHash!==requestHash||duplicates[0].status!=='draft')
   fail('Cette note a déjà été enregistrée. Ouvrez la fiche pour la relire.',409);
  return result(duplicates[0]);
 }

 // Caller provides the same transaction/snapshot as ordinary handover writes.
 // This creates an unpublished instruction, not a passation, task or point.
 const {card}=await service.captureInstruction(clientId,{captureId:input.captureId,title,content,category:'handover'});
 const {id,tenant,client,version,created,updated,...data}=card;
 const saved=await store.update(card,version,{
  ...data,handoverIntakeHash:requestHash,handoverMissingFields:input.missingFields,
  handoverEvidence:proofs,sourceIds:[...new Set([...card.sourceIds,...proofs.filter(ref=>ref.kind==='source').map(ref=>ref.id)])],
 });
 return result(saved);
}

export function projectConversationHandoverCards(cards,sources,user){
 if(!cards.some(card=>typeof card.handoverIntakeHash==='string'))return cards;
 const cardById=new Map(cards.map(row=>[row.id,row])),sourceById=new Map(sources.map(row=>[row.id,row]));
 return cards.map(card=>{
  if(typeof card.handoverIntakeHash!=='string')return card;
  const {handoverIntakeHash,handoverEvidence,...safe}=card,refs=Array.isArray(handoverEvidence)?handoverEvidence.filter(Boolean):[];
  const evidence=refs.flatMap(ref=>{
   const row=(ref.kind==='card'?cardById:sourceById).get(ref.id);
   const quote=currentQuote(row,ref,card);
   if(!quote)return [];
   const readable=user.role!=='reader'||ref.kind==='card'||cards.some(c=>c.client===card.client&&c.tenant===card.tenant&&
    c.status==='published'&&!c.invalidated&&c.sourceIds?.includes(ref.id)&&c.sourceVersions&&
    Object.hasOwn(c.sourceVersions,ref.id)&&c.sourceVersions[ref.id]===ref.version);
   return readable?[{kind:ref.kind,id:ref.id,version:ref.version,quote}]:[];
  });
  const originalSources=new Set(refs.filter(ref=>ref.kind==='source').map(ref=>ref.id));
  const activeSources=new Set(evidence.filter(ref=>ref.kind==='source').map(ref=>ref.id));
  return {...safe,conversationHandoverDraft:true,evidence,sourceIds:(safe.sourceIds??[]).filter(id=>!originalSources.has(id)||activeSources.has(id)),handoverEvidenceStale:evidence.length!==refs.length};
 });
}

export async function requireCurrentConversationHandoverEvidence(store,card){
 if(typeof card?.handoverIntakeHash!=='string')return;
 for(const ref of card.handoverEvidence??[]){
  const row=await store.get(ref.id,ref.kind==='card'?'cards':'sources',card.tenant);
  if(!currentQuote(row,ref,card))proofError();
 }
}
