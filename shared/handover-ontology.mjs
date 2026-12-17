import {HandoverService} from '../server/generated/handover-service.mjs';

const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const projectedAssignee=(objects,id,clientId)=>id&&objects.find(o=>o.kind==='member'&&o.id===id&&o.access.includes(clientId));
const pointProofRefs=refs=>[...new Map((Array.isArray(refs)?refs:[]).flatMap(ref=>{
 const {kind,id,version}=ref??{};
 if(!['card','source'].includes(kind)||typeof id!=='string'||!id||!Number.isSafeInteger(version)||version<1)return [];
 return [[JSON.stringify([kind,id,version]),{kind,id,version}]];
})).values()];
const currentPointProof=(row,ref,tenant,client)=>row&&row.tenant===tenant&&row.client===client&&
 row.version===ref.version&&(ref.kind==='card'?row.status==='published'&&!row.invalidated:!row.deleted);
const clean=r=>{const{id,tenant,client,version,created,updated,...value}=r;return value};
const str=(v,max=1000)=>{if(typeof v!=='string'||!v.trim()||v.length>max)fail('Une valeur du plan est vide ou trop longue.');return v.trim()};
const digest=async v=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v))))].map(v=>v.toString(16).padStart(2,'0')).join('');

// Capabilities, relations and constraints are domain data, never phrase matchers.
export const ontology={version:'handover-1',objects:{
 dossier:'Dossier client du cabinet',member:'Membre actif avec ses accès',source:'Document versionné',
 instruction:'Consigne à relire ou validée',task:'Action attribuée',point:'Information manquante',
 handover:'Passation avec ses participants',plan:'Prochaine action, responsable et blocage du dossier',
},relations:{belongsTo:'objet → dossier',cites:'consigne/action/point → document ou consigne',
 assignedTo:'action/plan → membre',includes:'passation → dossiers',participates:'passation → membres'},
 actions:{
 import_document:'Classer une pièce jointe dans un dossier existant',
 create_instruction:'Enregistrer une consigne en brouillon, jamais la valider automatiquement',
 create_task:'Créer une action attribuée, éventuellement liée à une passation et à ses preuves',
 update_task:'Modifier le responsable, le titre, la date ou l’état d’une action existante',
 create_point:'Ajouter une information à clarifier',close_point:'Clore un point existant',
 prepare_handover:'Créer une passation pour un dossier avec un repreneur',
 update_handover_plan:'Définir la prochaine action, son responsable, son échéance et son blocage',
 revise_document:'Enregistrer une nouvelle version du document et invalider les consignes dépendantes',
}};

export async function ontologySnapshot(store,user,{scope,allowClient=async()=>true,projectSharedCampaigns=false}={}){
 const accessible=(await store.list('clients',user.tenant)).filter(c=>c.tenant===user.tenant&&
  (user.role==='admin'||user.access?.includes(c.id)));
 const clients=scope?accessible.filter(c=>c.id===scope):accessible;
 if(scope&&!clients.length)fail('Dossier introuvable ou non accessible.',404);
 const allowed=[];for(const c of clients)if(await allowClient(c))allowed.push(c);
 if(scope&&!allowed.length)fail('L’IA n’est pas autorisée pour ce dossier.',403);
 const ids=new Set(allowed.map(c=>c.id)),objects=[],texts={};
 const add=(kind,r,fields)=>objects.push({kind,id:r.id,version:r.version??1,clientId:r.client??null,...fields});
 for(const c of allowed)add('dossier',c,{name:c.name,status:c.status});
 const members=await store.portfolioMembers?.(user.tenant)??[];
 for(const m of members.filter(m=>m.active&&m.tenant!==null)){
  const access=[...ids].filter(id=>m.role==='admin'||m.access?.includes(id));
  if(access.length)add('member',m,{name:m.name,role:m.role,access});
 }
 const cards=(await store.list('cards',user.tenant)).filter(r=>ids.has(r.client)&&r.status!=='archived'&&
  (user.role!=='reader'||r.status==='published'&&!r.invalidated));
 const published=cards.filter(r=>r.status==='published'&&!r.invalidated);
 for(const r of cards){add('instruction',r,{name:r.title,status:r.status,invalidated:!!r.invalidated,sourceIds:r.sourceIds??[]});texts[r.id]=r.content??''}
 const sources=(await store.list('sources',user.tenant)).filter(r=>ids.has(r.client)&&!r.deleted&&
  (user.role!=='reader'||published.some(c=>c.sourceIds?.includes(r.id))));
 for(const r of sources){add('source',r,{name:r.name,authorId:r.authorId});texts[r.id]=r.text??''}
 const pointCards=new Map(published.map(r=>[r.id,r]));
 const readerSources=new Set(published.filter(r=>r.tenant===user.tenant)
  .flatMap(r=>(r.sourceIds??[]).map(id=>JSON.stringify([r.client,id]))));
 const pointSources=new Map(sources.filter(r=>user.role!=='reader'||readerSources.has(JSON.stringify([r.client,r.id]))).map(r=>[r.id,r]));
 for(const[kind,table,fields]of[
  ['task','tasks',['title','done','ownerId','campaignId','due','evidence','evidenceList','sourceIds']],
  ['point','points',['title','status','owner','due']],
  ['plan','handover-plans',['campaignId','ownerId','nextAction','due','blocker']],
 ])for(const r of(await store.list(table,user.tenant)).filter(r=>ids.has(r.client))){
  const values=Object.fromEntries(fields.map(k=>[k,r[k]??null]));
  // Preserve the original fingerprint for name-only points and never guess an assignee by label.
  if(kind==='point'){
   if(projectedAssignee(objects,r.ownerId,r.client))values.ownerId=r.ownerId;
   const proofRefs=pointProofRefs(r.proofRefs).filter(ref=>currentPointProof(
    (ref.kind==='card'?pointCards:pointSources).get(ref.id),ref,user.tenant,r.client));
   if(proofRefs.length)values.proofRefs=proofRefs;
  }
  add(kind,r,values);
 }
 // Only the two public demo reads explicitly opt in. A selected dossier may
 // link to an existing portfolio handover, without expanding the graph.
 const canProject=projectSharedCampaigns===true&&scope&&user.demo===true&&user.active===true&&user.tenant==='demo-conseil';
 const cabinetClients=canProject?new Map(accessible.map(c=>[c.id,c])):null;
 const allowedForCampaign=new Map([...ids].map(id=>[id,true]));
 const memberIds=new Set(objects.filter(o=>o.kind==='member').map(o=>o.id));
 for(const r of await store.list('campaigns',user.tenant)){
  if(!Array.isArray(r.clientIds)||!r.clientIds.length)continue;
  if(r.clientIds.every(id=>ids.has(id))){
   add('handover',r,{name:r.name,clientIds:r.clientIds,status:r.status,contributorId:r.contributorId,readerId:r.readerId,validatorId:r.validatorId,due:r.due});
   continue;
  }
  if(!cabinetClients||r.tenant!==user.tenant||!['collecte','revue'].includes(r.status)||!r.clientIds.includes(scope)||
     new Set(r.clientIds).size!==r.clientIds.length||!r.clientIds.every(id=>cabinetClients.has(id)))continue;
  for(const id of r.clientIds)if(!allowedForCampaign.has(id)){
   try{allowedForCampaign.set(id,Boolean(await allowClient(cabinetClients.get(id))))}
   catch(error){if(![403,404].includes(error?.status))throw error;allowedForCampaign.set(id,false)}
  }
  if(!r.clientIds.every(id=>allowedForCampaign.get(id)===true))continue;
  const member=id=>memberIds.has(id)?id:null;
  add('handover',{id:r.id,version:r.version},{name:r.name,clientIds:[scope],status:r.status,
   contributorId:member(r.contributorId),readerId:member(r.readerId),validatorId:member(r.validatorId),due:r.due});
 }
 if(objects.length>400)fail('Ce périmètre est trop large. Choisissez un dossier dans le chat.',413);
 objects.sort((a,b)=>a.kind.localeCompare(b.kind)||a.id.localeCompare(b.id));
 const relations=objects.flatMap(o=>[
  ...(o.clientId?[{type:'belongsTo',from:o.id,to:o.clientId}]:[]),
  ...[...new Set([...(o.sourceIds??[]),...(o.proofRefs??[]).map(ref=>ref.id),...(o.evidenceList??[]).map(e=>e.id),...(o.evidence?.id?[o.evidence.id]:[])])].filter(id=>objects.some(n=>n.id===id)).map(to=>({type:'cites',from:o.id,to})),
  ...(o.ownerId?[{type:'assignedTo',from:o.id,to:o.ownerId}]:[]),
  ...(o.clientIds??[]).map(to=>({type:'includes',from:o.id,to})),
  ...[o.contributorId,o.readerId,o.validatorId].filter(Boolean).map(to=>({type:'participates',from:o.id,to})),
 ]);
 return {version:ontology.version,actor:{id:user.id,role:user.role},objects,relations,texts};
}

export function ontologyInput(body){
 const question=str(body?.question,2000),scope=body.scope&&body.scope!=='@cabinet'?str(body.scope,100):null;
 if(!Array.isArray(body.history??[])||(body.history??[]).length>12)fail('Historique trop long.');
 const history=(body.history??[]).map(t=>({role:['user','assistant'].includes(t.role)?t.role:fail('Historique invalide.'),text:str(t.text,5000)}));
 if(!Array.isArray(body.uploads??[])||(body.uploads??[]).length>4)fail('Ajoutez jusqu’à quatre documents.');
 const uploads=(body.uploads??[]).map((u,i)=>({id:'upload:'+i,name:str(u.name,180),text:str(u.text,50000)}));
 if(uploads.reduce((n,u)=>n+u.text.length,0)>100000)fail('Les documents sont trop volumineux.');
 if(!Array.isArray(body.context??[])||(body.context??[]).length>8)fail('Contexte invalide.');
 const context=(body.context??[]).map(r=>({id:str(r.id,100),kind:r.kind,version:r.version}));
 return {question,scope,history,uploads,context,...(body.taskDeadlineClearPreview===true?{taskDeadlineClearPreview:true}:{})};
}

export function ontologyEvidence(ref,snapshot,uploads=[]){
 const object=snapshot.objects.find(o=>o.id===ref?.id&&['source','instruction'].includes(o.kind));
 const upload=uploads.find(u=>u.id===ref?.id),content=upload?.text??snapshot.texts[object?.id];
 if(!content||!upload&&object.version!==ref.version)fail('Une référence a changé ou n’est pas accessible.',409);
 const quote=str(ref.quote,800);if(quote.length<12||!content.includes(quote))fail('La citation ne correspond pas au document.',409);
 return {id:ref.id,version:upload?1:object.version,kind:upload||object.kind==='source'?'source':'card',quote};
}

export function validateOntologyResult(output,snapshot,input){
 const answer=str(output?.answer,5000),actions=output?.actions??[],questions=output?.questions??[];
 if(!Array.isArray(actions)||actions.length>16||!Array.isArray(questions)||questions.length>3)fail('Plan IA invalide.');
 const clarification=questions.map(q=>str(q,400));
 if(clarification.length&&actions.length)fail('Une demande incomplète ne peut pas être exécutée.');
 const manager=['admin','manager'].includes(snapshot.actor.role),writer=manager||snapshot.actor.role==='contributor';
 const used=new Set(),created=new Set();
 const validated=actions.map(a=>{
  if(!a||!Object.hasOwn(ontology.actions,a.type)||!writer)fail('Action non autorisée.',403);
  const dossier=snapshot.objects.find(o=>o.id===a.clientId&&o.kind==='dossier');if(!dossier)fail('Dossier du plan non accessible.',404);
  const v={type:a.type,clientId:dossier.id,title:a.title??'',content:a.content??'',targetId:a.targetId??null,
   ownerId:(a.type==='prepare_handover'?a.readerId??a.ownerId:a.ownerId)??null,campaignId:a.campaignId??null,due:a.due??null,done:a.done??false,category:a.category??'handover',
   blocker:a.blocker??'',contributorId:a.contributorId??null,validatorId:a.validatorId??null,clientIds:a.clientIds??[dossier.id],evidence:(a.evidence??[]).map(r=>ontologyEvidence(r,snapshot,input.uploads))};
  if(v.type==='update_handover_plan'&&v.campaignId&&v.campaignId!=='@new'){
   // A blank model field is not permission to clear an existing deadline or blocker.
   const plan=snapshot.objects.find(o=>o.kind==='plan'&&o.clientId===v.clientId&&o.campaignId===v.campaignId);
   if(plan){
    if(v.due===null||(typeof v.due==='string'&&!v.due.trim()))v.due=plan.due??null;
    if(typeof v.blocker==='string'&&v.blocker.length<=1000&&!v.blocker.trim())v.blocker=plan.blocker??'';
   }
  }
  if(v.type==='update_task'){
   const matching=snapshot.objects.filter(o=>o.id===v.targetId&&o.kind==='task'&&o.clientId===v.clientId);
   if(matching.length!==1||matching[0].version!==a.version)fail('L’objet à modifier a changé.',409);
   const target=matching[0];
   // The strict provider schema emits null even for unchanged nullable fields.
   if(a.clearDeadline!=null&&typeof a.clearDeadline!=='boolean')fail('Suppression d’échéance invalide.');
   if(a.clearDeadline===true){
    if(input.taskDeadlineClearPreview!==true)fail('Actualisez Tacivora avant de proposer une suppression d’échéance.',409);
    if(a.due!==null)fail('Une suppression explicite ne peut pas définir une autre échéance.');
    v.clearDeadline=true;
   }else if(a.due==null)v.due=target.due??null;
   if(a.done==null)v.done=target.done??false;
  }else if(a.clearDeadline===true)fail('Cette action ne peut pas supprimer une échéance.');
  if(v.evidence.length>8)fail('Trop de références.');
  if(v.evidence.some(r=>!r.id.startsWith('upload:')&&snapshot.objects.find(o=>o.id===r.id)?.clientId!==v.clientId))fail('Référence issue d’un autre dossier.');
  if(v.due!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(v.due)||!Number.isFinite(Date.parse(v.due))||new Date(v.due).toISOString().slice(0,10)!==v.due))fail('Date invalide.');
  if(typeof v.done!=='boolean')fail('État de tâche invalide.');
  if(v.ownerId){const m=snapshot.objects.find(o=>o.kind==='member'&&o.id===v.ownerId&&o.access.includes(v.clientId));if(!m)fail('Responsable non accessible.',403)}
  if(['prepare_handover','update_handover_plan'].includes(v.type)&&!manager)fail('Un responsable doit préparer la passation.',403);
  if(['create_task','update_task','prepare_handover','update_handover_plan'].includes(v.type)&&!v.ownerId)fail('Le responsable doit être précisé pour l’action : '+v.type+'.');
  if(['create_task','create_point','prepare_handover','create_instruction','update_task'].includes(v.type))v.title=str(v.title,v.type==='create_instruction'?110:300);
  if(['create_instruction','revise_document'].includes(v.type)){v.content=str(v.content,10000);if(v.content.length<20)fail('Contenu trop court.')}
  if(!['context','cycle','specifics','controls','ongoing','handover'].includes(v.category))fail('Rubrique inconnue.');
  if(v.type==='update_handover_plan'){v.content=str(v.content,600);if(typeof v.blocker!=='string'||v.blocker.length>1000)fail('Blocage invalide.')}
  const targetKind={update_task:'task',close_point:'point',revise_document:'source'}[v.type];
  if(targetKind){const target=snapshot.objects.find(o=>o.id===v.targetId&&o.kind===targetKind&&o.clientId===v.clientId);if(!target||target.version!==a.version)fail('L’objet à modifier a changé.',409);v.version=target.version;
   if(used.has(target.id))fail('Un objet ne peut être modifié deux fois dans le même plan.');used.add(target.id);
   if(v.type==='revise_document'&&!manager&&target.authorId!==snapshot.actor.id)fail('Seul l’auteur ou un responsable peut modifier ce document.',403);
   if(v.type==='update_task'&&!manager&&snapshot.objects.find(o=>o.id===v.targetId)?.ownerId!==snapshot.actor.id)fail('Seul le responsable de l’action peut la modifier.',403);
  }
  if(v.type==='import_document'){if(!input.uploads.some(u=>u.id===v.targetId)||used.has(v.targetId))fail('Pièce jointe invalide.');used.add(v.targetId)}
  if(v.type==='prepare_handover'){
   if(!Array.isArray(v.clientIds)||!v.clientIds.length||v.clientIds.length>100||!v.clientIds.includes(v.clientId)||new Set(v.clientIds).size!==v.clientIds.length)fail('Portefeuille invalide.');
   for(const id of v.clientIds){
    if(!snapshot.objects.some(o=>o.kind==='dossier'&&o.id===id))fail('Dossier du portefeuille non accessible.',404);
    if(created.has(id))fail('Une seule passation par dossier dans un plan.');created.add(id);
    for(const memberId of[v.ownerId,v.contributorId,...(v.validatorId?[v.validatorId]:[])]){
     const m=snapshot.objects.find(o=>o.kind==='member'&&o.id===memberId&&o.access.includes(id));if(!m)fail('Précisez des participants ayant accès à tous les dossiers.',403);
     if(memberId===v.validatorId&&!['admin','manager'].includes(m.role))fail('Le validateur doit être responsable.',403);
    }
   }
   if(v.contributorId===v.ownerId||v.validatorId===v.contributorId)fail('Le repreneur et le validateur doivent être distincts du contributeur.');
  }
  if(v.campaignId==='@new'){if(!created.has(v.clientId)||v.type==='prepare_handover')fail('La passation doit être créée avant ses actions.')}
  else if(v.campaignId){const c=snapshot.objects.find(o=>o.id===v.campaignId&&o.kind==='handover'&&o.clientIds.includes(v.clientId)&&['collecte','revue'].includes(o.status));if(!c)fail('Passation absente ou clôturée.',409)}
  if(v.type==='update_handover_plan'&&!v.campaignId)fail('Choisissez une passation.');
  return v;
 });
 for(const a of validated)for(const e of a.evidence.filter(e=>e.id.startsWith('upload:')))if(!validated.some(b=>b.type==='import_document'&&b.targetId===e.id&&b.clientId===a.clientId))fail('Le document cité doit être classé dans le même dossier.');
 const references=(output.references??[]).map(r=>ontologyEvidence(r,snapshot,input.uploads));if(references.length>8)fail('Trop de citations.');
 return {engine:'ai',answer,questions:clarification,actions:validated,references};
}

export async function saveOntologyRun(store,user,snapshot,input,result){
 return store.put('ontology-runs',user.tenant,null,{authorId:user.id,status:'proposed',expires:new Date(Date.now()+30*60000).toISOString(),
  fingerprint:await digest(snapshot),scope:input.scope,input,result});
}

export async function applyOntologyRun(store,user,id,snapshot,{persistPointLinks=false,taskDeadlineClearPreview=false}={}){
 const run=await store.get(id,'ontology-runs',user.tenant);
 if(!run||run.authorId!==user.id)fail('Proposition introuvable.',404);
 if(run.status==='applied')return run.applied;
 if(Date.parse(run.expires)<Date.now())fail('Cette proposition a expiré. Demandez une nouvelle préparation.',409);
 if(run.fingerprint!==await digest(snapshot))fail('Les dossiers ou les accès ont changé. Demandez une nouvelle préparation.',409);
 const result=validateOntologyResult(run.result,snapshot,run.input);
 if(!result.actions.length)fail('Cette réponse ne contient pas d’action.');
 if(taskDeadlineClearPreview!==true&&result.actions.some(action=>action.clearDeadline===true))
  fail('Actualisez Tacivora pour relire la suppression d’échéance avant de la confirmer.',409);
 // A pending proposal made before deployment may have displayed different values.
 if(result.actions.some((action,i)=>{
  const prior=run.result.actions[i];
  return (action.type==='update_handover_plan'&&(action.due!==prior.due||action.blocker!==prior.blocker))
   ||(action.type==='update_task'&&(action.due!==prior.due||action.done!==prior.done||action.clearDeadline!==prior.clearDeadline));
 }))
  fail('La proposition a changé. Demandez une nouvelle préparation.',409);
 const service=new HandoverService(store,user),campaigns=new Map(),uploads=new Map(),saved=[];
 // The caller must execute this whole function in one transaction / demo snapshot.
 for(const a of result.actions.filter(a=>a.type==='import_document')){
  const doc=run.input.uploads.find(u=>u.id===a.targetId);
  const imported=await service.importTexts(a.clientId,[{name:doc.name,content:doc.text,type:'txt'}]);
  const source=await store.get(imported.documents[0].id,'sources',user.tenant);uploads.set(doc.id,source);saved.push({type:a.type,id:source.id,clientId:a.clientId});
 }
 for(const a of result.actions.filter(a=>a.type!=='import_document')){
  let row;const campaignId=a.campaignId==='@new'?campaigns.get(a.clientId):a.campaignId;
  const evidence=a.evidence.map(e=>{const source=uploads.get(e.id);return source?{...e,id:source.id,version:source.version}:e});
  const metadata={engine:'ai',ontologyRunId:run.id,authorId:user.id,evidence,sourceIds:evidence.filter(e=>e.kind==='source').map(e=>e.id)};
  if(a.type==='prepare_handover'){row=await store.put('campaigns',user.tenant,null,{name:a.title,description:'Préparée depuis le chat',clientIds:a.clientIds,contributorId:a.contributorId,readerId:a.ownerId,validatorId:a.validatorId,due:a.due,status:'collecte',teamPending:!a.validatorId,ontologyRunId:run.id});for(const id of a.clientIds)campaigns.set(id,row.id)}
  else if(a.type==='create_instruction'){const captured=await service.captureInstruction(a.clientId,{captureId:crypto.randomUUID(),title:a.title,content:a.content,category:a.category});row=captured.card;
   row=await store.update(row,row.version,{...clean(row),...metadata,sourceIds:[...row.sourceIds,...metadata.sourceIds],generated:true});
  }else if(a.type==='create_task')row=await store.put('tasks',user.tenant,a.clientId,{title:a.title,ownerId:a.ownerId,due:a.due,done:false,campaignId,...metadata,evidence:evidence[0]??null,evidenceList:evidence});
  else if(a.type==='create_point'){
   const assignee=projectedAssignee(snapshot.objects,a.ownerId,a.clientId);
   // Store versions rather than excerpts, including the exact stored version of any imported document.
   const proofRefs=[];
   if(persistPointLinks===true){
    for(const ref of pointProofRefs(evidence)){
     const source=await store.get(ref.id,ref.kind==='card'?'cards':'sources',user.tenant);
     if(currentPointProof(source,ref,user.tenant,a.clientId))proofRefs.push(ref);
    }
   }
   row=await store.put('points',user.tenant,a.clientId,{title:a.title,owner:assignee?.name??'À attribuer',
    ...(persistPointLinks===true&&assignee?{ownerId:assignee.id}:{}),due:a.due,status:'open',engine:'ai',ontologyRunId:run.id,authorId:user.id,
    ...(proofRefs.length?{proofRefs}:{})});
  }
  else if(a.type==='update_task'||a.type==='close_point'){
   const old=await store.get(a.targetId,a.type==='update_task'?'tasks':'points',user.tenant);
   row=await store.update(old,a.version,{...clean(old),...(a.type==='close_point'?{status:'closed'}:{title:a.title,ownerId:a.ownerId,due:a.due,done:a.done}),ontologyRunId:run.id});
  }else if(a.type==='revise_document')row=(await service.replaceSource(a.targetId,{version:a.version,content:a.content})).source;
  else if(a.type==='update_handover_plan'){
   const old=(await store.list('handover-plans',user.tenant)).find(p=>p.client===a.clientId&&p.campaignId===campaignId);
   row=await service.savePlan(a.clientId,{campaignId,version:old?.version,ownerId:a.ownerId,nextAction:a.content,blocker:a.blocker,due:a.due});
  }
  saved.push({type:a.type,id:row.id,clientId:a.clientId});
 }
 const applied={runId:run.id,status:'applied',objects:saved};
 await store.update(run,run.version,{...clean(run),status:'applied',applied,appliedAt:new Date().toISOString()});
 await store.audit(user,'Plan IA appliqué',run.id,JSON.stringify(saved));return applied;
}
