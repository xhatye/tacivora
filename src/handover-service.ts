import {checkedDate} from './workflow-model.ts';
import {BLOCKS} from './types.ts';
import type {VatFollowUpLink} from './types.ts';
import {inspectDossier,fingerprint,interviewText} from './handover-logic.ts';
import {INSTRUCTION_ACTION_LIMIT,INSTRUCTION_LIMIT,INSTRUCTION_TITLE_LIMIT,instructionCategories} from './instruction.ts';
import {coverIsActive, parisToday, portfolioFields, portfolioReference, portfolioRowError, portfolioLimit, normalizePortfolioText, validPortfolioDate, type PortfolioImportResult, type PortfolioImportRow} from './vat-portfolio.ts';
type Row=Record<string,any>;
export interface HandoverStore{member?(id:string,tenant:string):Promise<Row|null>;portfolioMembers?(tenant:string):Promise<Row[]>;grantNewClient?(user:Row,clientId:string):Promise<void>;get(id:string,kind:string,tenant:string):Promise<Row|null>;list(kind:string,tenant:string):Promise<Row[]>;put(kind:string,tenant:string,client:string|null,data:Row,id?:string):Promise<Row>;update(row:Row,version:number,data:Row):Promise<Row>;audit(user:Row,action:string,target:string,detail?:string):Promise<unknown>}
function fail(message:string,status=400):never{throw Object.assign(new Error(message),{status})}
const text=(v:unknown,max=4000)=>{if(typeof v!=='string'||!v.trim()||v.length>max)fail('Le texte est vide ou trop long.');return (v as string).trim()};
const data=(r:Row)=>{const{id,tenant,client,version,created,updated,...p}=r;return p};
const canActForClient=(member:Row|null|undefined,id:string)=>Boolean(member?.active&&(member.role==='admin'||member.access?.includes(id)));
const passageKind='source-passages';
const followUpIdPrefix='vat-follow-up-';
const parisDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'});
function returnedVatCover(cover:Row) {
 const time=Date.parse(cover.returnedAt);
 return Number.isFinite(time)&&validPortfolioDate(cover.start)&&cover.start<=parisDay.format(time);
}
const followUpId=async(tenant:string,link:VatFollowUpLink)=>followUpIdPrefix+await fingerprint([tenant,link.coverId,link.entryId]);
function linkedUnfinishedEntry(cover:Row,task:Row,link:VatFollowUpLink){
 return task.tenant===cover.tenant&&task.client===cover.client&&task.campaignId===cover.campaignId&&
  link.coverId===cover.id&&link.planId===cover.planId&&returnedVatCover(cover)&&
  Array.isArray(cover.entries)&&cover.entries.some((entry:Row)=>entry.id===link.entryId&&entry.done===false);
}

function passageLabel(value:unknown){
 const label=text(value,32).normalize('NFC');
 if(/\p{C}/u.test(label))fail('Une étiquette doit tenir sur une seule ligne.');
 return label;
}

function passageDetails(body:Row){
 if(!Array.isArray(body.tags)||body.tags.length>6)fail('Choisissez jusqu’à 6 étiquettes.');
 const tags=[...new Map<string,string>(body.tags.map(value=>{
  const tag=passageLabel(value);
  return [tag.toLocaleLowerCase('fr'),tag];
 })).values()];
 if(typeof body.note!=='string'||body.note.length>1500)fail('Le commentaire est limité à 1 500 caractères.');
 return {tags,note:body.note.trim(),...(body.theme!==undefined?{theme:body.theme===null?null:passageLabel(body.theme)}:{})};
}

function passageResult(passage:Row,source:Row){
 const current=passage.sourceVersion===source.version;
 return {...passage,sourceName:source.name,current,excerpt:current?source.text.slice(passage.start,passage.end):null};
}

export class HandoverService{
 private store:HandoverStore;private user:Row;
 constructor(store:HandoverStore,user:Row){this.store=store;this.user=user}
 private write(){if(!['admin','manager','contributor'].includes(this.user.role))fail('Votre rôle ne permet pas cette action.',403)}
 private manager(){if(!['admin','manager'].includes(this.user.role))fail('Un responsable doit effectuer cette action.',403)}
 async client(id:string){const c=await this.store.get(id,'clients',this.user.tenant);if(!c||c.tenant!==this.user.tenant||(this.user.role!=='admin'&&!this.user.access?.includes(c.id)))fail('Dossier introuvable ou non accessible.',404);return c!}
 private async rows(kind:string,id:string){return (await this.store.list(kind,this.user.tenant)).filter(r=>r.client===id)}

 async agentParticipants(id:string){
  this.manager();await this.client(id);
  return (await this.store.portfolioMembers?.(this.user.tenant)??[]).filter(member=>canActForClient(member,id)).map(member=>({
   id:member.id,name:member.name,role:member.role,initials:member.name.split(/\s+/).slice(0,2).map((word:string)=>word[0]).join(''),access:[id],
  }));
 }

 async applyAgentPlan(id:string,body:Row){
  this.manager();const client=await this.client(id);
  const requestId=text(body.requestId,80);if(!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(requestId))fail('Identifiant de demande invalide.');
  const ownerId=text(body.ownerId,100),member=await this.store.member?.(ownerId,this.user.tenant);
  if(!canActForClient(member,id))fail('Choisissez un membre actif ayant accès au dossier.',403);
  if(!Array.isArray(body.tasks)||body.tasks.length<1||body.tasks.length>8)fail('Choisissez entre une et huit tâches.');
  const tasks=[];
  for(const task of body.tasks){
   const title=text(task?.title,300),ref=task?.evidence;
   if(!ref||!['source','card'].includes(ref.kind)||!Number.isInteger(ref.version))fail('Source de tâche invalide.');
   const row=await this.store.get(text(ref.id,100),ref.kind==='source'?'sources':'cards',this.user.tenant);
   if(!row||row.tenant!==this.user.tenant||row.client!==id||row.deleted||row.version!==ref.version||ref.kind==='card'&&(row.status!=='published'||row.invalidated))fail('Une source a changé. Préparez à nouveau les tâches.',409);
   const quote=text(ref.quote,800);if(quote.length<12||!(row.text??row.content??'').includes(quote))fail('Le passage source ne correspond plus au document.',409);
   tasks.push({title,evidence:{id:row.id,version:row.version,kind:ref.kind,quote}});
  }
  const inputHash=await fingerprint({ownerId,tasks,create:body.create===true,campaignId:body.campaignId??null});
  const previous=(await this.rows('tasks',id)).filter(t=>t.agentRequestId===requestId&&t.authorId===this.user.id);
  if(previous.length){if(previous.some(t=>t.agentInputHash!==inputHash))fail('Cette demande a déjà été enregistrée avec un autre contenu.',409);return {tasks:previous,campaignId:previous[0].campaignId,clientId:id};}
  let campaign:Row|null|undefined;
  if(body.create===true){campaign=await this.store.put('campaigns',this.user.tenant,null,{name:'Reprise · '+client.name,description:'Reprise préparée depuis le chat',clientIds:[id],contributorId:this.user.id,readerId:ownerId,validatorId:null,due:null,status:'collecte',teamPending:true});}
  else {campaign=body.campaignId?await this.store.get(text(body.campaignId,100),'campaigns',this.user.tenant):undefined;if(!campaign||campaign.tenant!==this.user.tenant||!campaign.clientIds?.includes(id)||!['collecte','revue'].includes(campaign.status))fail('Choisissez une reprise ouverte pour ajouter les tâches.',409);for(const otherId of campaign.clientIds)await this.client(otherId);}
  const saved=[];
  for(const task of tasks)saved.push(await this.store.put('tasks',this.user.tenant,id,{...task,done:false,ownerId,campaignId:campaign.id,authorId:this.user.id,agentRequestId:requestId,agentInputHash:inputHash,sourceIds:task.evidence.kind==='source'?[task.evidence.id]:[]}));
  await this.store.audit(this.user,'Reprise préparée dans le chat',id,`${saved.length} tâche(s) · ${member!.name}`);
  return {tasks:saved,campaignId:campaign.id,clientId:id};
 }

 async captureInstruction(id:string,body:Row){
  this.write();
  await this.client(id);
  const content=text(body.content,INSTRUCTION_LIMIT),title=text(body.title,INSTRUCTION_TITLE_LIMIT);
  if(content.length<20||content.includes('\0'))fail('Saisissez une consigne d’au moins 20 caractères.');
  if(!instructionCategories.includes(body.category))fail('Choisissez une rubrique pour la fiche.');
  if(typeof body.captureId!=='string'||!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.captureId))fail('Identifiant de la consigne invalide.');
  const action=body.action===undefined?'':text(body.action,INSTRUCTION_ACTION_LIMIT);
  const captureHash=await fingerprint({content,title,category:body.category,action});
  const previous=(await this.rows('cards',id)).find(card=>card.captureId===body.captureId&&card.authorId===this.user.id);
  if(previous){
   if(previous.captureHash!==captureHash)fail('Cette consigne a déjà été enregistrée. Ouvrez sa fiche pour la modifier.',409);
   return {card:previous};
  }

  const {tenant,id:authorId,name:author}=this.user;
  const source=await this.store.put('sources',tenant,id,{
   name:title,type:'instruction',text:content,hash:await fingerprint(content),authorId,deleted:false,status:'ready',
  });
  const card=await this.store.put('cards',tenant,id,{
   title,content,category:body.category,sourceIds:[source.id],status:'draft',authorId,author,
   engine:'human',invalidated:false,generated:false,history:[],captureId:body.captureId,captureHash,
  });
  if(action)await this.store.put('tasks',tenant,id,{title:action,done:false,ownerId:authorId,cardId:card.id});
  await this.store.audit(this.user,'Consigne ajoutée au dossier',id);
  return {card};
 }

 private async passageSource(sourceId:string){
  const source=await this.store.get(sourceId,'sources',this.user.tenant);
  if(!source||source.deleted||typeof source.text!=='string')fail('Source introuvable.',404);
  await this.client(source.client);
  return source;
 }
 async sourcePassages(sourceId:string){
  this.write();
  const source=await this.passageSource(sourceId);
  const passages=await this.rows(passageKind,source.client);
  return passages.filter(p=>p.sourceId===sourceId&&!p.deleted).map(p=>passageResult(p,source));
 }
 async dossierPassages(clientId:string){
  this.write();
  await this.client(clientId);
  const [sources,passages]=await Promise.all([this.rows('sources',clientId),this.rows(passageKind,clientId)]);
  const available=new Map(sources.filter(s=>!s.deleted&&typeof s.text==='string').map(s=>[s.id,s]));
  return passages.flatMap(p=>{
   const source=available.get(p.sourceId);
   return source&&!p.deleted?[passageResult(p,source)]:[];
  });
 }
 async saveSourcePassage(sourceId:string,body:Row){
  this.write();
  const source=await this.passageSource(sourceId);
  const {start,end,sourceVersion}=body;
  if(source.version!==sourceVersion)fail('La source a changé. Rouvrez-la avant d’annoter un passage.',409);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>source.text.length||end<=start||end-start>1200||!source.text.slice(start,end).trim())fail('Sélectionnez un passage de 1 à 1 200 caractères.');
  const details=passageDetails(body);
  const existing=(await this.rows(passageKind,source.client)).find(p=>!p.deleted&&p.sourceId===source.id&&p.sourceVersion===sourceVersion&&p.start===start&&p.end===end&&p.authorId===this.user.id&&p.note===details.note&&JSON.stringify(p.tags)===JSON.stringify(details.tags));
  if(existing)return passageResult(existing,source);
  const row=await this.store.put(passageKind,this.user.tenant,source.client,{sourceId:source.id,sourceVersion,start,end,...details,authorId:this.user.id,author:this.user.name});
  await this.store.audit(this.user,'Passage de source annoté',source.id);
  return passageResult(row,source);
 }
 async updateSourcePassage(passageId:string,body:Row,remove=false){
  this.write();
  const passage=await this.store.get(passageId,passageKind,this.user.tenant);
  if(!passage||passage.deleted)fail('Annotation introuvable.',404);
  const source=await this.passageSource(passage.sourceId);
  if(passage.client!==source.client)fail('Annotation introuvable.',404);
  if(this.user.role==='contributor'&&passage.authorId!==this.user.id)fail('Seul l’auteur ou un responsable peut modifier cette annotation.',403);
  const changes=remove?{deleted:true,note:'',tags:[],theme:null}:passageDetails(body);
  const updated=await this.store.update(passage,body.version,{...data(passage),...changes});
  await this.store.audit(this.user,remove?'Annotation retirée':'Annotation modifiée',source.id);
  return remove?{id:updated.id}:passageResult(updated,source);
 }
 async bundle(id:string){await this.client(id);const groups:Row[][]=[];for(const kind of ['cards','sources','interviews','points','tasks','handover-questions','handover-receipts','handover-plans'])groups.push(await this.rows(kind,id));const[cards,sources,interviews,points,tasks,questions,receipts,plans]=groups;return{cards,sources,interviews,points,tasks,questions,receipts,plans}}
 // Post-return work doesn't rewrite what a recipient had already accepted.
 // A marker alone is insufficient: require the exact persisted returned note and canonical task ID.
 private async receiptTasks(id:string,tasks:Row[]){
  const candidates=tasks.filter(task=>typeof task.id==='string'&&task.id.startsWith(followUpIdPrefix)&&task.vatFollowUp);
  if(!candidates.length)return tasks;
  const covers=new Map((await this.rows('vat-covers',id)).map(cover=>[cover.id,cover]));
  const operational=new Set<string>();
  for(const task of candidates){
   const link=task.vatFollowUp as VatFollowUpLink,cover=covers.get(link.coverId);
   if(cover&&linkedUnfinishedEntry(cover,task,link)&&task.id===await followUpId(this.user.tenant,link))operational.add(task.id);
  }
  return tasks.filter(task=>!operational.has(task.id));
 }
 private async snapshot(b:Awaited<ReturnType<HandoverService['bundle']>>){return fingerprint({cards:b.cards.filter(c=>c.status==='published'&&!c.invalidated).map(c=>[c.id,c.version]).sort(),tasks:b.tasks.map(t=>[t.id,t.version,t.done]).sort(),points:b.points.filter(p=>p.status==='open').map(p=>[p.id,p.version]).sort(),questions:b.questions.map(q=>[q.id,q.version,q.status]).sort(),plans:b.plans.map(p=>[p.id,p.version]).sort()})}
 async report(id:string){const b=await this.bundle(id),reader=this.user.role==='reader',valid=b.cards.filter(c=>c.status==='published'&&!c.invalidated),tasks=await this.receiptTasks(id,b.tasks),snapshot=await this.snapshot({...b,tasks});const findings=reader?[]:inspectDossier(b);const resolutions=await this.rows('handover-resolutions',id);const pending=[];for(const f of findings){const signature=await fingerprint(f);if(!resolutions.some(r=>r.findingId===f.id&&r.signature===signature))pending.push({...f,signature})}
  const practice=valid.slice().sort((a,b)=>a.id.localeCompare(b.id)).slice(0,3).map(c=>({id:c.id+':'+c.version,cardId:c.id,title:c.title,prompt:'Expliquez comment vous appliquerez « '+c.title+' » lors de votre première intervention.',excerpt:c.content.slice(0,800)}));
  return{snapshot,findings:pending,practice,questions:b.questions.filter(q=>!reader||q.authorId===this.user.id),receipts:b.receipts.filter(r=>!reader||r.authorId===this.user.id).map(r=>({...r,current:r.snapshot===snapshot})),ownTasksRemaining:tasks.filter(t=>t.ownerId===this.user.id&&!t.done).length,openQuestions:b.questions.filter(q=>q.authorId===this.user.id&&q.status!=='closed').length,validCards:valid.length,invalidated:b.cards.filter(c=>c.invalidated&&c.status!=='archived').length,engine:'rules',checkedAt:new Date().toISOString()}
 }
 async ask(id:string,body:Row){await this.client(id);const question=text(body.question,1000),existing=(await this.rows('handover-questions',id)).find(q=>q.authorId===this.user.id&&q.question===question&&q.status!=='closed');if(existing)return existing;const campaigns=(await this.store.list('campaigns',this.user.tenant)).filter(c=>c.clientIds?.includes(id)&&!['clôturée','archivée'].includes(c.status));const row=await this.store.put('handover-questions',this.user.tenant,id,{question,authorId:this.user.id,author:this.user.name,ownerId:campaigns[0]?.contributorId||null,status:'open',answer:'',answerBy:null,cardIds:[]});await this.store.audit(this.user,'Question de reprise posée',id);return row}
 async answer(questionId:string,body:Row){this.write();const q=await this.store.get(questionId,'handover-questions',this.user.tenant);if(!q)fail('Question introuvable.',404);await this.client(q!.client);if(q!.authorId===this.user.id)fail('La réponse doit venir d’un autre membre du cabinet.',403);if(this.user.role==='contributor'&&q!.answerById&&q!.answerById!==this.user.id)fail('Seul l’auteur de la réponse ou un responsable peut la modifier.',403);const cardIds=[...new Set<string>(Array.isArray(body.cardIds)?body.cardIds:[])].slice(0,5);for(const id of cardIds){const c=await this.store.get(id,'cards',this.user.tenant);if(!c||c.client!==q!.client||c.status!=='published'||c.invalidated)fail('Une fiche citée n’est plus disponible.',409)}const answer=text(body.answer,4000);let createdSourceId=q!.createdSourceId||null,createdCardId=q!.createdCardId||null;if(body.createDraft===true){if(createdSourceId){const existing=await this.store.get(createdSourceId,'sources',this.user.tenant);if(existing&&!existing.deleted)await this.replaceSource(existing.id,{version:existing.version,content:answer})}else{const source=await this.store.put('sources',this.user.tenant,q!.client,{name:'Réponse à la question : '+q!.question.slice(0,120),text:answer,type:'handover-answer',hash:await fingerprint(answer),authorId:this.user.id,deleted:false,status:'ready'});createdSourceId=source.id;const card=await this.store.put('cards',this.user.tenant,q!.client,{title:q!.question.slice(0,180),content:answer,category:'handover',status:'draft',sourceIds:[source.id],authorId:this.user.id,author:this.user.name,engine:'human',invalidated:false,generated:false,history:[]});createdCardId=card.id}}const row=await this.store.update(q!,body.version,{...data(q!),answer,createdSourceId,createdCardId,answerBy:this.user.name,answerById:this.user.id,answeredAt:new Date().toISOString(),status:'answered',cardIds});await this.store.audit(this.user,'Réponse à une question de reprise',q!.client);return row}
 async closeQuestion(questionId:string,body:Row){const q=await this.store.get(questionId,'handover-questions',this.user.tenant);if(!q)fail('Question introuvable.',404);await this.client(q!.client);if(q!.authorId!==this.user.id)fail('Seule la personne qui a posé la question peut confirmer sa résolution.',403);if(q!.status!=='answered'||!q!.answer)fail('Une réponse est nécessaire avant confirmation.',409);return this.store.update(q!,body.version,{...data(q!),status:'closed',closedAt:new Date().toISOString()})}
 async receive(id:string,body:Row){const b=await this.bundle(id);const campaigns=(await this.store.list('campaigns',this.user.tenant)).filter(c=>c.clientIds?.includes(id));if(this.user.role!=='reader'&&!campaigns.some(c=>c.readerId===this.user.id))fail('Seul le repreneur de ce dossier peut confirmer sa réception.',403);const report=await this.report(id);if(body.snapshot!==report.snapshot)fail('Le dossier a changé. Relisez les nouvelles versions avant de confirmer.',409);if(!report.validCards||report.invalidated||report.ownTasksRemaining||report.openQuestions)fail('Terminez vos actions, faites répondre à vos questions et attendez la relecture des fiches modifiées.',409);if(body.confirmed!==true)fail('Confirmez la lecture et la mise en pratique des consignes.');const answers=report.practice.map(p=>({id:p.id,cardId:p.cardId,prompt:p.prompt,answer:text(body.answers?.[p.id],3000)}));if(answers.some(a=>a.answer.length<20))fail('Expliquez votre démarche en au moins 20 caractères pour chaque mise en situation.');const old=b.receipts.find(r=>r.authorId===this.user.id&&r.snapshot===report.snapshot);if(old)return old;const row=await this.store.put('handover-receipts',this.user.tenant,id,{authorId:this.user.id,author:this.user.name,snapshot:report.snapshot,answers,confirmedAt:new Date().toISOString(),cardVersions:b.cards.filter(c=>c.status==='published'&&!c.invalidated).map(c=>({id:c.id,version:c.version}))});await this.store.audit(this.user,'Réception du dossier confirmée',id);return row}
 async resolveFinding(id:string,body:Row){this.manager();const report=await this.report(id),finding=report.findings.find(f=>f.id===body.findingId);if(!finding||finding.signature!==body.signature)fail('Ce contrôle a changé. Actualisez le dossier.',409);if(!['conflict','clarify'].includes(finding.kind))fail('Complétez les informations ou faites relire les fiches concernées.');const explanation=text(body.explanation,2000);if(explanation.length<30)fail('Expliquez pourquoi ces indications sont compatibles ou comment le point a été vérifié (30 caractères).');const r=await this.store.put('handover-resolutions',this.user.tenant,id,{findingId:finding.id,signature:finding.signature,explanation,authorId:this.user.id,author:this.user.name,resolvedAt:new Date().toISOString()});await this.store.audit(this.user,'Contrôle de passation vérifié',id);return r}
 async replaceSource(sourceId:string,body:Row){this.write();const source=await this.store.get(sourceId,'sources',this.user.tenant);if(!source||source.deleted)fail('Source introuvable.',404);await this.client(source!.client);if(this.user.role==='contributor'&&source!.authorId!==this.user.id)fail('Seul l’auteur de la source ou un responsable peut la remplacer.',403);if(source!.version!==body.version)fail('La source a changé. Actualisez avant de la remplacer.',409);const content=text(body.content,200000);if(content.length<20)fail('La source doit contenir au moins 20 caractères.');if(content===source!.text)return{source:source!,affected:0,unchanged:true};const history=(await this.rows('source-versions',source!.client)).filter(r=>r.sourceId===sourceId);if(history.length>=20)fail('Cette source atteint la limite de 20 versions archivées pour les essais.');await this.store.put('source-versions',this.user.tenant,source!.client,{sourceId,name:source!.name,text:source!.text,sourceVersion:source!.version,hash:source!.hash,changedBy:this.user.name});const updated=await this.store.update(source!,body.version,{...data(source!),text:content,hash:await fingerprint(content),status:'ready',lastChangeBy:this.user.name,lastChangeAt:new Date().toISOString()});let affected=0;for(const c of (await this.rows('cards',source!.client)).filter(c=>c.status!=='archived'&&c.sourceIds?.includes(sourceId))){await this.store.update(c,c.version,{...data(c),status:'review',invalidated:true,invalidationReason:'source-updated',invalidatedBy:this.user.name});affected++}await this.store.audit(this.user,'Nouvelle version de source',source!.name,affected+' fiche(s) à relire');return{source:updated,affected,unchanged:false}}
 async sourceHistory(sourceId:string){this.write();const s=await this.store.get(sourceId,'sources',this.user.tenant);if(!s)fail('Source introuvable.',404);await this.client(s!.client);return(await this.rows('source-versions',s!.client)).filter(r=>r.sourceId===sourceId).sort((a,b)=>b.sourceVersion-a.sourceVersion)}
 async withdrawSource(sourceId:string){this.manager();const source=await this.store.get(sourceId,'sources',this.user.tenant);if(!source||source.deleted)return;await this.client(source.client);await this.store.put('source-versions',this.user.tenant,source.client,{sourceId,name:source.name,text:source.text,sourceVersion:source.version,changedBy:this.user.name});await this.store.update(source,source.version,{...data(source),text:'',deleted:true,status:'withdrawn',lastChangeAt:new Date().toISOString()});for(const c of (await this.rows('cards',source.client)).filter(c=>c.status!=='archived'&&c.sourceIds?.includes(source.id)))await this.store.update(c,c.version,{...data(c),status:'review',invalidated:true,invalidationReason:'source-withdrawn'});await this.store.audit(this.user,'Document retiré du dossier connecté',source.name)}
 async archiveCard(cardId:string,body:Row){this.manager();const c=await this.store.get(cardId,'cards',this.user.tenant);if(!c)fail('Fiche introuvable.',404);await this.client(c!.client);const row=await this.store.update(c!,body.version,{...data(c!),status:'archived',invalidated:false,archivedAt:new Date().toISOString(),archivedBy:this.user.name});await this.store.audit(this.user,'Fiche archivée',c!.title);return row}
 async publish(cardId:string,body:Row){this.manager();const c=await this.store.get(cardId,'cards',this.user.tenant);if(!c)fail('Fiche introuvable.',404);await this.client(c!.client);if(c!.authorId===this.user.id)fail('Une autre personne doit valider la fiche.',403);if(body.confirmed!==true||!c!.sourceIds?.length)fail('Confirmez la relecture du contenu et des sources.');const sourceVersions:Record<string,number>={};for(const id of c!.sourceIds){const s=await this.store.get(id,'sources',this.user.tenant);if(!s||s.client!==c!.client||s.deleted)fail('Source supprimée ou invalide.');if(c!.invalidated&&body.sourceVersions?.[id]!==s!.version)fail('Les sources ont changé. Ouvrez les nouvelles versions et confirmez leur relecture.',409);sourceVersions[id]=s!.version;if(c!.engine==='ai')for(const proof of (c!.evidence||[]).filter((p:Row)=>p.id===id)){const normalized=(v:string)=>v.normalize('NFC').replace(/\s+/g,' ').trim();if(!normalized(s!.text).includes(normalized(proof.quote)))fail('Une citation IA ne correspond plus à la source. Modifiez ou régénérez le brouillon avant validation.',409)}}const result=await this.store.update(c!,body.version,{...data(c!),status:'published',invalidated:false,validator:this.user.name,validatorId:this.user.id,publishedAt:new Date().toISOString(),reviewDue:new Date(Date.now()+90*86400000).toISOString().slice(0,10),sourceVersions});await this.store.audit(this.user,'Fiche publiée après relecture',c!.title);return result}
 async importTexts(id:string,documents:Row[]){this.write();const dossier=await this.client(id);if(!Array.isArray(documents)||!documents.length||documents.length>20)fail('Choisissez entre 1 et 20 documents.');const results=[];for(const doc of documents){const name=text(doc.name,180).replace(/[<>/\\]/g,'_'),content=text(doc.content,200000);if(content.length<20)fail('Document sans texte exploitable : '+name);const hash=await fingerprint(content),existing=(await this.rows('sources',id)).find(s=>!s.deleted&&(doc.externalKey?s.externalKey===doc.externalKey:s.hash===hash));if(existing){if(existing.hash===hash){results.push({id:existing.id,name,status:'unchanged',affected:0});continue}if(doc.externalKey){const updated=await this.replaceSource(existing.id,{version:existing.version,content});results.push({id:existing.id,name,status:'updated',affected:updated.affected});continue}}const source=await this.store.put('sources',this.user.tenant,id,{name,type:doc.type||'txt',text:content,hash,status:'ready',authorId:this.user.id,deleted:false,externalKey:doc.externalKey||null,origin:doc.externalKey?(['gmail','pennylane','sharepoint','onedrive','googledrive','outlook'].includes(doc.externalKey.split(':')[0])?doc.externalKey.split(':')[0]:'microsoft'):'upload',fictionalOnly:dossier.dataScope!=='real'});results.push({id:source.id,name,status:'imported',affected:0})}await this.store.audit(this.user,'Lot de documents importé',id,results.length+' document(s)');return{documents:results}}
 async syncInterview(before:Row|undefined,after:Row){
  if(!before||before.id!==after.id||before.client!==after.client||before.authorId!==after.authorId)return;
  // Take this list before replacing any sources, so editing multiple answers
  // together cannot cause one replacement to masquerade as another old answer.
  const sources=(await this.rows('sources',after.client)).filter(s=>
   s.type==='interview'&&!s.deleted&&s.authorId===before.authorId);
  for(const block of BLOCKS){
   const old=interviewText(before,block.key),current=interviewText(after,block.key);
   if(old===current||old.length<30)continue;
   const input=before.id+block.key+old;
   // Hosted/documentary builds hashed the raw input; older consumers also
   // recognized the JSON-encoded digest. The demo only saved a block label.
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input));
   const rawHash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
   const encodedHash=await fingerprint(input);
   for(const source of sources.filter(s=>s.text===old&&
    (s.hash===rawHash||s.hash===encodedHash||s.name==='Entretien · '+block.name))){
    await this.replaceSource(source.id,{version:source.version,content:current.length>=20?current:'Explication retirée : cette rubrique doit être documentée à nouveau.'});
   }
  }
 }

 async importVatPortfolio(body:Row,realAllowed:()=>Promise<boolean>=async()=>false):Promise<PortfolioImportResult>{
  if(this.user.role!=='admin')fail('L’administration du cabinet doit confirmer l’import.',403);
  const tenant=this.user.tenant, scope=body.dataScope;
  if(!['fictional','real'].includes(scope))fail('Choisissez la nature des dossiers.');
  if(scope==='real'&&!(await realAllowed()))fail('Les dossiers réels ne sont pas encore ouverts pour ce cabinet.',403);
  if(!Array.isArray(body.rows)||!body.rows.length||body.rows.length>portfolioLimit)fail('Importez entre 1 et 100 dossiers.');
  const rows:PortfolioImportRow[]=body.rows.map((input:Row,index:number)=>{
   const line=Number.isInteger(input?.line)&&input.line>0&&input.line<=5000?input.line:index+2;
   const row={line} as PortfolioImportRow;
   for(const [key] of portfolioFields){
    if(typeof input?.[key]!=='string')fail('Ligne '+line+' : champ invalide.');
    row[key]=input[key].trim();
   }
   const issue=portfolioRowError(row);
   if(issue)fail('Ligne '+line+' : '+issue);
   return row;
  });
  const references=rows.map(row=>portfolioReference(row.reference));
  if(new Set(references).size!==references.length)fail('Une référence apparaît plusieurs fois dans le fichier.');
  const importId=typeof body.importId==='string'&&/^[0-9a-f-]{36}$/i.test(body.importId)?body.importId:'';
  const existingCampaigns=await this.store.list('campaigns',tenant);
  let campaign=body.campaignId
   ? existingCampaigns.find(item=>item.id===body.campaignId)
   : importId?existingCampaigns.find(item=>item.portfolioImportId===importId):undefined;
  if(body.campaignId&&!campaign)fail('Passation introuvable.',404);
  if(campaign&&!['collecte','revue'].includes(campaign.status))fail('Choisissez une passation en préparation ou en relecture.',409);
  const newCampaign=campaign?null:{
   name:text(body.name,140),
   due:checkedDate(body.due),
   description:'Portefeuille TVA importé',
   clientIds:[],contributorId:this.user.id,readerId:null,validatorId:null,status:'collecte',teamPending:true,
   ...(importId?{portfolioImportId:importId}:{}),
  };
  if(newCampaign&&!newCampaign.due)fail('Choisissez la date de la reprise.');
  const clients=await this.store.list('clients',tenant);
  const clientsByRef=new Map<string,Row|null>();
  for(const client of clients){
   const ref=portfolioReference(client.reference||'');
   if(ref)clientsByRef.set(ref,clientsByRef.has(ref)?null:client);
  }
  const matched=rows.map((row,index)=>{
   const client=clientsByRef.get(references[index]);
   if(client===null)fail('Ligne '+row.line+' : plusieurs dossiers portent cette référence.',409);
   if(client&&(client.dataScope||'fictional')!==scope)fail('Ligne '+row.line+' : le type du dossier existant diffère du type choisi.',409);
   return {row,client};
  });
  const added=matched.filter(({client})=>!client||!campaign||!campaign.clientIds.includes(client.id));
  if((campaign?.clientIds.length||0)+added.length>portfolioLimit)fail('Une passation peut contenir jusqu’à 100 dossiers.');
  const members=await this.store.portfolioMembers?.(tenant)||[];
  const clientIds:string[]=[...(campaign?.clientIds||[])];
  let created=0,updated=0,unchanged=0,unassigned=0;
  for(const item of matched){
   if(item.client)continue;
   const {row}=item;
   item.client=await this.store.put('clients',tenant,null,{
    name:row.name,reference:row.reference,dataScope:scope,
    initials:row.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase(),
    sector:'À renseigner',legal:'À renseigner',owner:this.user.name,status:'À compléter',
   });
   await this.store.grantNewClient?.(this.user,item.client.id);
   created++;
  }
  for(const {client} of matched)if(!clientIds.includes(client!.id))clientIds.push(client!.id);
  if(newCampaign)campaign=await this.store.put('campaigns',tenant,null,{...newCampaign,clientIds});
  else if(added.length)campaign=await this.store.update(campaign!,campaign!.version,{...data(campaign!),clientIds,teamPending:true});
  const plans=new Map((await this.store.list('handover-plans',tenant)).filter(plan=>plan.campaignId===campaign!.id).map(plan=>[plan.client,plan]));
  for(const {row,client} of matched){
   const id=client!.id, previous=plans.get(id);
   const matches=row.responsible?members.filter(member=>[member.name,member.email].some(value=>
    typeof value==='string'&&normalizePortfolioText(value)===normalizePortfolioText(row.responsible))):[];
   const ownerId=previous?.ownerId||(matches.length===1&&canActForClient(matches[0],id)?matches[0].id:'');
   if(row.responsible&&!ownerId)unassigned++;
   const oldVat=previous?.vat;
   const vat=oldVat?.completed?oldVat:{
    ...oldVat,period:oldVat?.period||row.period,deadline:oldVat?.deadline||row.deadline||null,
    missingDocuments:oldVat?.documentStatus==='received'?oldVat.missingDocuments:oldVat?.missingDocuments||row.documents,
    lastCheck:oldVat?.lastCheck||row.lastCheck,cardId:oldVat?.cardId||null,completed:false,
   };
   const value={
    ...data(previous||{}),campaignId:campaign!.id,ownerId,
    nextAction:previous?.nextAction||row.action,blocker:previous?.blocker||'',due:previous?.due||null,vat,
   };
   if(previous&&JSON.stringify(value)===JSON.stringify(data(previous))){unchanged++;continue;}
   if(previous)await this.store.update(previous,previous.version,value);
   else await this.store.put('handover-plans',tenant,id,value);
   updated++;
  }
  await this.store.audit(this.user,'Portefeuille TVA importé',campaign!.name,rows.length+' dossier(s)');
  return {campaignId:campaign!.id,created,updated,unchanged,unassigned};
 }

 async scheduleVatCover(campaignId:string,body:Row){
  this.manager();
  const tenant=this.user.tenant, campaign=await this.store.get(campaignId,'campaigns',tenant);
  if(!campaign||['clôturée','archivée'].includes(campaign.status))fail('Passation active introuvable.',404);
  const start=checkedDate(body.start), end=checkedDate(body.end);
  if(!start||!end||start<parisToday()||end<start)fail('Choisissez des dates de remplacement valides, à partir d’aujourd’hui.');
  const replacement=await this.store.member?.(text(body.replacementId,120),tenant);
  const ids:unknown[]=Array.isArray(body.planIds)?[...new Set(body.planIds)]:[];
  if(!ids.length||ids.length>portfolioLimit||ids.some(id=>typeof id!=='string'))fail('Sélectionnez entre 1 et 100 dossiers.');
  const plansById=new Map((await this.store.list('handover-plans',tenant)).filter(plan=>plan.campaignId===campaignId&&plan.vat).map(plan=>[plan.id,plan]));
  const covers=await this.store.list('vat-covers',tenant);
  const pending=[];
  for(const id of ids){
   const plan=plansById.get(id);
   if(!plan?.client||!campaign.clientIds.includes(plan.client))fail('Un des dossiers a changé. Actualisez la passation.',409);
   const client=await this.client(plan!.client);
   if(!plan!.ownerId||plan!.ownerId===replacement?.id)fail('Choisissez un remplaçant différent du titulaire pour « '+client.name+' ».');
   if(!canActForClient(replacement,client.id))fail('Le remplaçant doit déjà avoir accès à « '+client.name+' ».',403);
   const existing=covers.filter(cover=>cover.client===client.id&&!cover.returnedAt);
   if(existing.some(cover=>cover.planId===id&&cover.start===start&&cover.end===end&&cover.replacementId===replacement!.id))continue;
   if(existing.some(cover=>cover.start<=end&&cover.end>=start))fail('Un remplacement couvre déjà ces dates pour « '+client.name+' ».',409);
   pending.push({plan,client});
  }
  for(const {plan,client} of pending)await this.store.put('vat-covers',tenant,client.id,{
   campaignId,planId:plan!.id,ownerId:plan!.ownerId,replacementId:replacement!.id,start,end,
   acknowledgedAt:null,returnedAt:null,entries:[],
  });
  if(pending.length)await this.store.audit(this.user,'Remplacement TVA planifié',campaign.name,pending.length+' dossier(s)');
  return {scheduled:pending.length};
 }

 async setCampaignParticipants(id:string,body:Row){
  this.manager();
  const campaign=await this.store.get(id,'campaigns',this.user.tenant);
  if(!campaign)fail('Passation introuvable.',404);
  const clientIds:string[]=campaign!.clientIds;
  for(const clientId of clientIds)await this.client(clientId);
  if(['clôturée','archivée'].includes(campaign!.status))fail('Cette passation est clôturée.',409);
  const participants:Record<string,string>={};
  for(const key of ['contributorId','readerId','validatorId']){
   const memberId=text(body[key],120);
   const member=await this.store.member?.(memberId,this.user.tenant);
   if(!member||clientIds.some(clientId=>!canActForClient(member,clientId)))fail('Chaque participant doit avoir accès aux dossiers de la passation.');
   if(key==='validatorId'&&!['admin','manager'].includes(member!.role))fail('Sélectionnez un responsable pour valider.');
   participants[key]=memberId;
  }
  if(participants.contributorId===participants.validatorId)fail('La validation exige une autre personne.');
  const result=await this.store.update(campaign!,body.version,{...data(campaign!),...participants,teamPending:false});
  await this.store.audit(this.user,'Participants de passation définis',campaign!.name);
  return result;
 }

 async updateVatCover(id:string,body:Row){
  const cover=await this.store.get(id,'vat-covers',this.user.tenant);
  if(!cover)fail('Remplacement introuvable.',404);
  await this.client(cover!.client);
  const manager=['admin','manager'].includes(this.user.role);
  const replacement=cover!.replacementId===this.user.id;
  if(cover!.returnedAt)fail('Ce remplacement est terminé.',409);
  const value=data(cover!);
  if(body.action==='return'){
   if(!manager&&this.user.id!==cover!.ownerId)fail('Seul le titulaire ou un responsable peut terminer le remplacement.',403);
   value.returnedAt=new Date().toISOString();
  }else{
   if(!manager&&!replacement)fail('Cette action est réservée au remplaçant ou au responsable.',403);
   if(!coverIsActive(cover! as {start:string;end:string;returnedAt?:string|null}))fail('Le remplacement n’est pas en cours.',409);
   if(body.action==='acknowledge'){
    if(!replacement)fail('Seul le remplaçant peut confirmer la prise en charge.',403);
    if(cover!.acknowledgedAt)return cover;
    value.acknowledgedAt=new Date().toISOString();
   }else if(body.action==='add'){
    if(cover!.entries.length>=30)fail('Le journal contient déjà 30 actions.');
    if(typeof body.done!=='boolean')fail('Choisissez l’état de l’action.');
    value.entries=[...cover!.entries,{id:crypto.randomUUID(),text:text(body.text,600),done:body.done,author:this.user.name,at:new Date().toISOString()}];
   }else if(body.action==='resolve'){
    if(!cover!.entries.some((entry:Row)=>entry.id===body.entryId))fail('Action introuvable.',404);
    value.entries=cover!.entries.map((entry:Row)=>entry.id===body.entryId?{...entry,done:true}:entry);
   }else fail('Action de remplacement inconnue.');
  }
  const result=await this.store.update(cover!,body.version,value);
  if(body.action==='return')await this.store.audit(this.user,'Retour du titulaire confirmé',cover!.client);
  return result;
 }

 async createVatFollowUp(coverId:string,entryId:string,body:Row){
  this.write();
  if(body?.confirmed!==true)fail('Confirmez la création de la tâche de suivi.');
  const title=text(body.title,300),tenant=this.user.tenant;
  const cover=await this.store.get(coverId,'vat-covers',tenant);
  if(!cover?.client)fail('Remplacement introuvable.',404);
  const client=await this.client(cover.client);
  if(!returnedVatCover(cover))fail('Confirmez le retour du titulaire avant de créer un suivi.',409);
  const entry=Array.isArray(cover.entries)&&cover.entries.find((item:Row)=>item.id===entryId);
  if(!entry)fail('Point du journal introuvable.',404);
  if(entry.done!==false)fail('Ce point est déjà terminé.',409);
  const plan=await this.store.get(cover.planId,'handover-plans',tenant);
  const campaign=await this.store.get(cover.campaignId,'campaigns',tenant);
  if(!plan?.vat||plan.client!==client.id||plan.campaignId!==cover.campaignId||!campaign?.clientIds?.includes(client.id)||
    !['collecte','revue','prête'].includes(campaign.status)||['archived','archivée','Archivé','Archivée'].includes(client.status))
   fail('Ce dossier n’a plus de reprise TVA active dans cette passation.',409);
  if(this.user.role==='contributor'&&this.user.id!==plan.ownerId)fail('Seul le titulaire actuel ou un responsable peut créer le suivi.',403);
  const owner=plan.ownerId&&await this.store.member?.(plan.ownerId,tenant);
  if(!canActForClient(owner,client.id))fail('Attribuez la reprise à un membre actif ayant accès au dossier.',409);
  const vatFollowUp={coverId:cover.id,entryId:entry.id,planId:plan.id};
  const id=await followUpId(tenant,vatFollowUp);
  const existing=await this.store.get(id,'tasks',tenant);
  if(existing){
   const link=existing.vatFollowUp as VatFollowUpLink|undefined;
   if(!link||link.entryId!==vatFollowUp.entryId||!linkedUnfinishedEntry(cover,existing,link))fail('Ce suivi ne peut pas être retrouvé.',409);
   return {task:existing,created:false};
  }
  const task=await this.store.put('tasks',tenant,client.id,{title,done:false,ownerId:plan.ownerId,campaignId:campaign.id,vatFollowUp,authorId:this.user.id},id);
  await this.store.audit(this.user,'Suivi de remplacement créé',client.id);
  return {task,created:true};
 }

 async savePlan(clientId:string,body:Row){
  this.manager();await this.client(clientId);
  const campaign=await this.store.get(text(body.campaignId,100),'campaigns',this.user.tenant);
  if(!campaign||!campaign.clientIds.includes(clientId))fail('Passation introuvable pour ce dossier.',404);
  if(['clôturée','archivée'].includes(campaign.status))fail('Cette passation est clôturée.',409);
  for(const key of ['ownerId','nextAction','blocker'])if(body[key]!==undefined&&typeof body[key]!=='string')fail('Le responsable, l’action et le blocage doivent être du texte.');
  const ownerId=typeof body.ownerId==='string'?body.ownerId:'';
  if(ownerId){const member=await this.store.member?.(ownerId,this.user.tenant);if(!member||!member.active||(member.role!=='admin'&&!member.access?.includes(clientId)))fail('Choisissez un membre actif ayant accès au dossier.');}
  const nextAction=typeof body.nextAction==='string'?body.nextAction.trim():'';
  const blocker=typeof body.blocker==='string'?body.blocker.trim():'';
  if(nextAction.length>600||blocker.length>1000)fail('Action ou blocage trop long.');
  const due=checkedDate(body.due??null),existing=(await this.rows('handover-plans',clientId)).find(p=>p.campaignId===campaign.id);
  if(existing&&(!Number.isInteger(body.version)||body.version!==existing.version))fail('Ce plan a changé. Actualisez.',409);
  if(!existing&&body.version!==undefined&&body.version!==null)fail('Ce plan a changé. Actualisez.',409);
  let vat=existing?.vat;
  if(body.vat===null)vat=null;
  else if(body.vat!==undefined){
   const input=body.vat;
   if(!input||typeof input!=='object'||Array.isArray(input)||typeof input.completed!=='boolean')fail('Suivi TVA invalide.');
   const field=(key:string,limit:number)=>{const v=input[key]??'';if(typeof v!=='string'||v.length>limit)fail('Un champ du suivi TVA est trop long ou invalide.');return v.trim()};
   const period=field('period',80),deadline=checkedDate(input.deadline??null),missingDocuments=field('missingDocuments',1000),lastCheck=field('lastCheck',1000),cardId=field('cardId',120)||null;
   if(input.completed&&(!period||!deadline||missingDocuments))fail('Renseignez la période et l’échéance et retirez les pièces manquantes avant de marquer le suivi TVA comme traité.');
   if(cardId&&cardId!==existing?.vat?.cardId){
    const card=await this.store.get(cardId,'cards',this.user.tenant);
    if(!card||card.client!==clientId||card.status!=='published'||card.invalidated)fail('Choisissez une fiche validée de ce dossier.');
   }
   const lastCheckDate=checkedDate(input.lastCheckDate===undefined?existing?.vat?.lastCheckDate??null:input.lastCheckDate);
   const watchPoint=input.watchPoint===undefined?existing?.vat?.watchPoint||'':field('watchPoint',1000);
   const documentStatus=input.documentStatus===undefined?existing?.vat?.documentStatus??null:input.documentStatus;
   if(documentStatus!==null&&!['expected','received','review'].includes(documentStatus))fail('Choisissez un état de pièces valide.');
   vat={period,deadline,missingDocuments,lastCheck,cardId,completed:input.completed,
    ...(lastCheckDate||existing?.vat?.lastCheckDate?{lastCheckDate}:{}),
    ...(watchPoint||existing?.vat?.watchPoint?{watchPoint}:{}),
    ...(documentStatus||existing?.vat?.documentStatus?{documentStatus}:{}),
   };
  }
  const value={campaignId:campaign.id,ownerId,nextAction,blocker,due,...(vat!==undefined?{vat}:{})};
  const result=existing?await this.store.update(existing,body.version,value):await this.store.put('handover-plans',this.user.tenant,clientId,value);
  await this.store.audit(this.user,'Plan de reprise enregistré',clientId);return result;
 }
 async campaignReady(campaign:Row){
  this.manager();if(!campaign.readerId||!campaign.validatorId||campaign.readerId===campaign.contributorId||campaign.validatorId===campaign.contributorId)fail('Choisissez un repreneur et un validateur distincts du contributeur.',409);
  for(const participantId of [campaign.contributorId,campaign.readerId,campaign.validatorId]){const m=await this.store.member?.(participantId,this.user.tenant);if(!m?.active||campaign.clientIds.some((id:string)=>m.role!=='admin'&&!m.access?.includes(id)))fail('Les participants doivent être actifs et avoir accès aux dossiers.',409);if(participantId===campaign.validatorId&&!['admin','manager'].includes(m.role))fail('Le validateur doit être responsable.',409);}
  for(const id of campaign.clientIds){const b=await this.bundle(id);if(!b.cards.some(c=>c.status==='published'&&!c.invalidated))fail('Chaque dossier doit comporter au moins une fiche validée.',409);if(b.cards.some(c=>c.status!=='archived'&&(c.status!=='published'||c.invalidated)))fail('Des fiches restent à valider.',409);const plan=(await this.rows('handover-plans',id)).find(p=>p.campaignId===campaign.id);if(!plan?.ownerId||!plan?.nextAction)fail('Attribuez la prochaine action de chaque dossier.',409);if(plan.blocker)fail('Un blocage doit être résolu avant la transmission.',409);const owner=await this.store.member?.(plan.ownerId,this.user.tenant);if(!owner?.active||(owner.role!=='admin'&&!owner.access?.includes(id)))fail('Le responsable du dossier n’a plus les accès nécessaires.',409);}
 }
 async canCloseCampaign(campaign:Row){for(const id of campaign.clientIds){const b=await this.bundle(id),hash=await this.snapshot({...b,tasks:await this.receiptTasks(id,b.tasks)});if(b.questions.some(q=>q.status!=='closed'))fail('Des questions de reprise restent ouvertes.',409);if(!b.receipts.some(r=>r.authorId===campaign.readerId&&r.snapshot===hash))fail('Le repreneur doit confirmer la réception de chaque dossier dans sa version actuelle.',409)}}
}
