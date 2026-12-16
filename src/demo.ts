import {visibleTaskEvidence} from '../shared/task-evidence.mjs';
import {cardBody} from '../shared/card-content.mjs';
import {checkCampaignTransition,templateId,INTERVIEW_TEMPLATES} from './workflow-model';
import {HandoverService} from './handover-service';
import {ontologyInput,ontologySnapshot,validateOntologyResult,saveOntologyRun,applyOntologyRun} from '../shared/handover-ontology.mjs';
import {cleanFollowups,interviewText} from './handover-logic';
/** Browser-only demonstrator. ALL seed data is fictional and public.
 * Production authorization lives in server/app.mjs, never in this module.
 * This module is included only in the explicitly labelled hosted demo build.
 */
import seed from './demo-seed.json';
import {demoReferenceDocuments} from './demo-documents';
import {BLOCKS} from './types';
import {download} from './api';
import {askPublicAi} from './public-ai-client';
import {validatePilot} from './pilot-metrics';
import type {Answer} from './types';
type Row=Record<string,any>;
type Database=Record<string,Row[]>;
const KEY='tacivora:fictional-demo:v1';const SESSION='tacivora:demo-persona:v1';

// Only the two fictional demo records can be held in page memory.
// A blocked store may throw on the getter itself, even before getItem runs.
function demoSlot(area:'sessionStorage'|'localStorage',key:string){
  let memory:string|null|undefined;
  return {
    temporary:()=>memory!==undefined,
    read(){
      if(memory!==undefined)return memory;
      try{return window[area].getItem(key)}
      catch{return memory=null}
    },
    write(value:string|null){
      if(memory!==undefined){memory=value;return}
      try{
        if(value===null)window[area].removeItem(key);
        else window[area].setItem(key,value);
      }catch(error){
        // Keep the existing disk-full warning for persistent demo data.
        if(area==='localStorage'&&(error as Error)?.name!=='SecurityError')throw error;
        memory=value;
      }
    },
  };
}
const demoData=demoSlot('localStorage',KEY);
const demoPersona=demoSlot('sessionStorage',SESSION);
function initial():Database{return structuredClone(seed)}
function withReferenceDocuments(db:Database):Database{
  const installed=db['seed-updates']??=[];
  if(installed.some(update=>update.id==='reference-documents-2026-11'))return db;
  for(const doc of demoReferenceDocuments){
    if(db.clients.some(client=>client.id===doc.client)&&!db.sources.some(source=>source.id===doc.id))db.sources.push({...doc});
  }
  db['seed-updates']=[...installed,{id:'reference-documents-2026-11'}];
  return db;
}
function withVatExample(db:Database,includePortfolio=true):Database{
 const campaign=db.campaigns.find(row=>row.id==='campaign-main');
 if(!campaign?.clientIds.includes('client-atelier'))return db;
 const plans=db['handover-plans']??=[];
 const now=new Date();
 const deadline=new Date(now.getTime()+4*86400000).toISOString().slice(0,10);
 const card=db.cards.find(row=>row.client==='client-atelier'&&row.title==='Collecte des justificatifs'&&row.status==='published'&&!row.invalidated);
 if(!plans.some(plan=>plan.campaignId===campaign.id&&plan.client==='client-atelier'))plans.push({id:'demo-vat-atelier',tenant:campaign.tenant,client:'client-atelier',campaignId:campaign.id,version:1,created:now.toISOString(),updated:now.toISOString(),ownerId:'user-thomas',due:deadline,blocker:'',nextAction:'Relancer Julie pour le second envoi de justificatifs.',vat:{period:'Période en cours (exemple)',deadline,missingDocuments:'Facture fournisseur et justificatif de l’avoir.',lastCheck:'Rapprochement des règlements avec les factures déjà reçues.',lastCheckDate:new Date(now.getTime()-86400000).toISOString().slice(0,10),cardId:card?.id??null,completed:false}});
 if(includePortfolio)for(const [client,member,action,period,missing,lastCheck] of [
  ['client-maison','user-thomas','Confirmer l’échéance avec le chef de mission.','Période en cours (exemple)','','Liste des justificatifs reçus vérifiée.'],
  ['client-studio','user-camille','Faire relire la consigne de contrôle.','Période suivante (exemple)','',''],
 ]){
  if(!campaign.clientIds.includes(client)||plans.some(plan=>plan.campaignId===campaign.id&&plan.client===client))continue;
  const isMaison=client==='client-maison';
  const due=isMaison?null:new Date(now.getTime()+12*86400000).toISOString().slice(0,10);
  plans.push({id:'demo-vat-'+client,tenant:campaign.tenant,client,campaignId:campaign.id,ownerId:member,version:1,
    created:now.toISOString(),updated:now.toISOString(),nextAction:action,due,blocker:'',
    vat:{period,deadline:due,missingDocuments:missing,lastCheck,cardId:null,completed:false}});
 }
 return db;
}
function database():Database{try{const value=JSON.parse(demoData.read()||'null');if(value&&Array.isArray(value.users)&&Array.isArray(value.cards))return withReferenceDocuments(withVatExample(value))}catch{}return withReferenceDocuments(withVatExample(initial()))}
let db=database();
function persist(){try{demoData.write(JSON.stringify(db))}catch{throw new Error('Le stockage de cet appareil est plein. Exportez vos données de démo avant de réessayer.')}}
function user(dataset:Database=db){const id=demoPersona.read();return dataset.users.find(u=>u.id===id&&u.active)}
function authorize(dataset:Database=db){const u=user(dataset);if(!u)throw new Error('Votre session de démonstration a expiré. Choisissez un profil.');return u}
function role(u:Row,roles:string[]){if(!roles.includes(u.role))throw new Error('Votre rôle ne permet pas cette action.')}
function access(u:Row,id:string,kind='clients',dataset:Database=db){const r=dataset[kind].find(x=>x.id===id&&x.tenant===u.tenant);const client=kind==='clients'?r:dataset.clients.find(c=>c.id===r?.client);if(!r||!client||!u.access.includes(client.id))throw new Error('Élément introuvable ou non accessible.');return r}
function text(value:unknown,max=10000){if(typeof value!=='string'||!value.trim()||value.length>max)throw new Error('Le texte est vide ou trop long.');return value.trim()}
function put(kind:string,u:Row,client:string|null,payload:Row){const r={...payload,id:crypto.randomUUID(),tenant:u.tenant,client,version:1,created:new Date().toISOString(),updated:new Date().toISOString()};db[kind].unshift(r);return r}
function update(row:Row,expected:number,patch:Row){if(row.version!==expected)throw new Error('Ce contenu a été modifié. Actualisez avant de réessayer.');Object.assign(row,patch,{version:row.version+1,updated:new Date().toISOString()});return row}
function audit(u:Row,action:string,target:string){put('audit',u,null,{actor:u.name,action,target,detail:''})}
function hasOriginalDemoCards(client:string,dataset:Database=db){
 const original=seed.cards.filter(card=>card.client===client&&card.status==='published'&&!card.invalidated);
 const current=dataset.cards.filter(card=>card.client===client&&card.status==='published'&&!card.invalidated);
 return original.length>0&&current.length===original.length&&original.every(card=>current.some(item=>item.id===card.id&&item.version===card.version&&item.content===card.content));
}
function originalContext(cards:Row[],sources:Row[]){
  return [
    ...seed.cards.filter(s=>cards.some(row=>row.id===s.id&&row.version===s.version&&row.content===s.content&&row.status==='published'&&!row.invalidated))
      .map(s=>'card:'+s.id+':'+s.version),
    ...[...seed.sources,...demoReferenceDocuments].filter(s=>sources.some(row=>row.id===s.id&&row.version===s.version&&row.text===s.text&&!row.deleted))
      .map(s=>'source:'+s.id+':'+s.version),
  ];
}
function state(u:Row,dataset:Database=db){const db=dataset;const ids=new Set<string>(u.access);const scoped=(kind:string)=>(db[kind]||[]).filter(r=>r.tenant===u.tenant&&ids.has(r.client));const cards=scoped('cards').filter(c=>u.role!=='reader'||c.status==='published'&&!c.invalidated);const sources=new Set(cards.filter(c=>c.status==='published').flatMap(c=>c.sourceIds));return {user:u,vatFollowUpWriteEnabled:true,tenant:db.tenants.find(t=>t.id===u.tenant),clients:db.clients.filter(c=>c.tenant===u.tenant&&ids.has(c.id)),campaigns:db.campaigns.filter(c=>c.tenant===u.tenant&&c.clientIds.some((id:string)=>ids.has(id))).map(c=>({...c,clientIds:c.clientIds.filter((id:string)=>ids.has(id))})),cards,sources:scoped('sources').filter(s=>!s.deleted&&(u.role!=='reader'||sources.has(s.id))).map(({text,...s})=>s),interviews:u.role==='reader'?[]:scoped('interviews'),tasks:visibleTaskEvidence(scoped('tasks'),cards,scoped('sources').filter(s=>u.role!=='reader'||sources.has(s.id))),points:scoped('points'),questions:scoped('questions').filter(q=>q.authorId===u.id&&q.citations.every((cite:Row)=>cards.some(c=>c.id===cite.cardId&&c.status==='published'&&!c.invalidated&&c.version===cite.version))),handoverPlans:scoped('handover-plans'),vatCovers:scoped('vat-covers'),handoverQuestions:scoped('handover-questions').filter(q=>u.role!=='reader'||q.authorId===u.id),members:db.users.filter(m=>m.tenant===u.tenant&&m.active).map(m=>u.role==='admin'?m:{id:m.id,name:m.name,initials:m.initials,role:m.role}),audit:u.role==='admin'?db.audit:[],invitations:u.role==='admin'?db.invites:[],usage:{questions:scoped('questions').length,generations:scoped('cards').filter(c=>c.generated).length},engine:'documentary',demo:true,...(demoData.temporary()?{demoTemporary:true}:{}),demoAiClients:[...ids].filter(id=>hasOriginalDemoCards(id,dataset)),demoAiContext:originalContext(cards,scoped('sources')),realDataAllowed:false}}
function normalize(s:string){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
async function demoRequestImpl(path:string,method:string,body:unknown):Promise<any>{
  await new Promise(r=>setTimeout(r,120));db=database();const b=(body||{}) as Row;
  if(path==='/session')return {user:user()||null,demo:true,engine:'documentary',blocks:BLOCKS,version:'0.1.0',realDataAllowed:false};
  if(path==='/demo'){const id=b.persona||'user-lea';const u=db.users.find(u=>u.id===id&&u.active);if(!u)throw new Error('Profil de démonstration indisponible.');demoPersona.write(id);return {user:u}}
  if(path==='/demo/vat-exercise'){
  const fixture=withVatExample(initial(),false);
  const colleague=fixture.users.find(person=>person.id==='user-thomas')!;
  return structuredClone(state(colleague,fixture));
 }
 if(path==='/logout'){demoPersona.write(null);return {ok:true}}
  if(path==='/pilot/review'){
    const u=authorize();
    role(u,['admin']);
    const reviews=db['pilot-review']??=[];
    const saved=reviews.find(review=>review.tenant===u.tenant);
    if(method==='GET')return {review:saved?structuredClone(saved):null};
    if(method==='PUT'){
      const review=validatePilot(b.review);
      if(!saved&&b.version!==null)throw new Error('Actualisez le bilan avant de l’enregistrer.');
      const result=saved?update(saved,b.version,review):put('pilot-review',u,null,review);
      persist();
      return {review:structuredClone(result)};
    }
  }
  const u=authorize();
  if(method==='PATCH'&&path==='/settings/cabinet'){
    role(u,['admin']);
    const tenant=db.tenants.find(t=>t.id===u.tenant)!;
    const name=text(b.name,120);
    if(typeof b.description!=='string'||b.description.length>240)throw new Error('La description est trop longue.');
    const previous=structuredClone(db);
    Object.assign(tenant,{name,description:b.description.trim()});
    audit(u,'Paramètres du cabinet modifiés',name);
    try{persist()}catch(error){db=previous;throw error}
    return {ok:true};
  }
  if(method==='PATCH'&&path==='/settings/profile'){
    const name=text(b.name,120);
    const previous=structuredClone(db);
    Object.assign(u,{name,initials:name.split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toLocaleUpperCase('fr')});
    try{persist()}catch(error){db=previous;throw error}
    return {ok:true};
  }
  const feature=await workflowRequest(u,path,method,(body||{}) as Row);if(feature.handled){if(method!=='GET')persist();return structuredClone(feature.result)}if(path==='/state')return structuredClone(state(u));
  let result:Row|Row[]|undefined;
  const parts=path.split('/').filter(Boolean);
  if(path==='/clients'&&method==='POST'){
    role(u,['admin','manager']);const name=text(b.name,120);result=put('clients',u,null,{name,initials:name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase(),sector:text(b.sector,100),legal:b.legal,status:'À compléter',reference:'HZ-'+crypto.randomUUID().slice(0,6).toUpperCase(),owner:u.name});result.client=result.id;u.access.push(result.id);audit(u,'Dossier créé',name);
  }else if(path==='/campaigns'&&method==='POST'){
    role(u,['admin','manager']);if(!b.clientIds?.length)throw new Error('Sélectionnez au moins un dossier.');b.clientIds.forEach((id:string)=>access(u,id));const members=[b.contributorId,b.readerId,b.validatorId].map(id=>db.users.find(m=>m.id===id&&m.tenant===u.tenant));if(members.some(m=>!m||b.clientIds.some((id:string)=>!m.access.includes(id))))throw new Error('Chaque personne doit avoir accès aux dossiers sélectionnés.');if(b.contributorId===b.validatorId)throw new Error('Le validateur doit être distinct du contributeur.');role(members[2]!,['admin','manager']);result=put('campaigns',u,null,{...b,name:text(b.name,140),status:'collecte'});audit(u,'Passation créée',result.name);
  }else if(parts[0]==='campaigns'&&method==='PATCH'){
    role(u,['admin','manager']);const c=db.campaigns.find(c=>c.id===parts[1]&&c.tenant===u.tenant);if(!c||c.clientIds.some((id:string)=>!u.access.includes(id)))throw new Error('Passation inaccessible.');if(!['collecte','revue','prête','clôturée','archivée'].includes(b.status))throw new Error('État invalide.');checkCampaignTransition(c.status,b.status);if(['prête','clôturée'].includes(b.status))await new HandoverService(featureStore(),u).campaignReady(c);if(b.status==='clôturée')await new HandoverService(featureStore(),u).canCloseCampaign(c);if(['prête','clôturée'].includes(b.status)&&db.cards.some(k=>c.clientIds.includes(k.client)&&k.status!=='published'&&k.status!=='archived'))throw new Error('Des fiches restent à valider avant de transmettre cette passation.');result=update(c,b.version,{status:b.status});audit(u,'État de passation modifié',c.name);
  }else if(parts[0]==='clients'&&parts[2]==='interview'){
    access(u,parts[1]);role(u,['admin','manager','contributor']);const row=db.interviews.find(i=>i.client===parts[1]&&i.authorId===u.id);result=row?update(row,b.version,{answers:b.answers}):put('interviews',u,parts[1],{authorId:u.id,answers:b.answers});audit(u,'Entretien enregistré',parts[1]);
  }else if(parts[0]==='clients'&&parts[2]==='sources'){
    access(u,parts[1]);role(u,['admin','manager','contributor']);const ext=b.name?.split('.').pop().toLowerCase();if(!['txt','md'].includes(ext))throw new Error('La démo en ligne accepte TXT et Markdown. Les imports PDF texte et DOCX sont disponibles dans la version serveur locale.');const bytes=Uint8Array.from(atob(b.base64),c=>c.charCodeAt(0));if(bytes.length>1024*1024)throw new Error('La démo en ligne est limitée à 1 Mo.');const value=new TextDecoder().decode(bytes);if(value.includes('\0')||value.length<20)throw new Error('Texte vide ou binaire non pris en charge.');const existing=db.sources.find(s=>s.client===parts[1]&&s.text===value&&!s.deleted);result=existing||put('sources',u,parts[1],{name:text(b.name,180),text:value,status:'ready',type:ext,deleted:false,authorId:u.id});audit(u,'Source fictive importée',b.name);
  }else if(parts[0]==='sources'&&method==='GET'){
    const s=access(u,parts[1],'sources');if(s.deleted||(u.role==='reader'&&!db.cards.some(c=>c.status==='published'&&!c.invalidated&&c.sourceIds.includes(s.id))))throw new Error('Source inaccessible.');return structuredClone(s);
  }else if(parts[0]==='sources'&&method==='DELETE'){
    role(u,['admin','manager']);const s=access(u,parts[1],'sources');s.text='';s.deleted=true;s.status='deleted';for(const c of db.cards.filter(c=>c.sourceIds.includes(s.id)))update(c,c.version,{status:'review',invalidated:true});db.questions=db.questions.filter(q=>!q.citations.some((c:Row)=>c.sourceIds.includes(s.id)));result={ok:true};audit(u,'Source supprimée et références invalidées',s.name);
  }else if(parts[0]==='clients'&&parts[2]==='generate'){
    access(u,parts[1]);role(u,['admin','manager','contributor']);const created:Row[]=[];
    for(const i of db.interviews.filter(i=>i.client===parts[1]))for(const block of BLOCKS){const content=interviewText(i as any,block.key).trim();if(!content||content.length<30)continue;const inputHash=i.id+block.key+content;if(db.cards.some(c=>c.inputHash===inputHash))continue;const s=put('sources',u,parts[1],{name:'Entretien · '+block.name,text:content,status:'ready',type:'interview',deleted:false,authorId:i.authorId});created.push(put('cards',u,parts[1],{title:block.name+' du dossier',content,category:block.key,status:'draft',author:u.name,authorId:u.id,sourceIds:[s.id],generated:true,inputHash,invalidated:false}));}
    for(const s of db.sources.filter(s=>s.client===parts[1]&&!s.deleted&&!['interview','instruction'].includes(s.type))){const inputHash=s.id+s.text;if(db.cards.some(c=>c.inputHash===inputHash))continue;created.push(put('cards',u,parts[1],{title:s.name.replace(/\.[^.]+$/,''),content:s.text.slice(0,5000),category:'specifics',status:'draft',author:u.name,authorId:u.id,sourceIds:[s.id],generated:true,inputHash,invalidated:false}));}
    if(!created.length)throw new Error('Aucun nouveau contenu à structurer. Complétez une réponse (30 caractères) ou ajoutez une source.');result={cards:created,engine:'documentary'};audit(u,'Brouillons structurés',`${created.length} fiches`);
  }else if(parts[0]==='cards'&&parts[2]==='publish'){
    role(u,['admin','manager']);const c=access(u,parts[1],'cards');if(c.authorId===u.id)throw new Error('La fiche doit être validée par une autre personne que son auteur.');if(!b.confirmed||c.sourceIds.some((id:string)=>!db.sources.some(s=>s.id===id&&!s.deleted)))throw new Error('Vérifiez les sources avant de publier.');result=update(c,b.version,{status:'published',invalidated:false,validator:u.name,validatorId:u.id,publishedAt:new Date().toISOString(),reviewDue:new Date(Date.now()+90*86400000).toISOString().slice(0,10)});audit(u,'Fiche publiée',c.title);
  }else if(parts[0]==='cards'&&method==='PATCH'){
    role(u,['admin','manager','contributor']);const c=access(u,parts[1],'cards');if(u.role==='contributor'&&c.authorId!==u.id)throw new Error('Seul son auteur peut modifier ce brouillon.');result=update(c,b.version,{title:text(b.title,180),...cardBody(c,b),status:'draft',author:u.name,authorId:u.id,validator:null,validatorId:null,evidence:[],engine:'human'});audit(u,'Fiche modifiée',c.title);
  }else if(parts[0]==='clients'&&parts[2]==='questions'){
    access(u,parts[1]);const question=text(b.question,1000);
    let aiLimitReached=false;
    if(b.engine==='ai'){
      if(!hasOriginalDemoCards(parts[1]))throw new Error('La recherche IA de la démo utilise les fiches fictives d’origine.');
      let answer:Pick<Answer,'engine'|'answer'|'citations'|'status'>|undefined;
      try{
        answer=await askPublicAi('demo-answer',{client:parts[1],persona:u.id,question},AbortSignal.timeout(25000));
      }catch(error){
        const status=(error as {status?:number})?.status;
        if(b.requireAi||status&&status!==429&&status<500)throw error;
        aiLimitReached=true;
      }
      db=database();
      if(user()?.id!==u.id||!hasOriginalDemoCards(parts[1]))throw new Error('Le dossier ou le rôle a changé. Relancez la demande.');
      access(u,parts[1]);
      if(answer){
        result=put('questions',u,parts[1],{...answer,authorId:u.id,question});persist();return structuredClone(result);
      }
    }
    const stop=new Set('avec pour dans quel quelle quels quelles comment pourquoi quand est sont des les une aux qui que ou sur mon mes son ses notre votre dossier trouver puis peux dois faut faire information informations'.split(' '));const words=[...new Set(normalize(question).match(/[a-z0-9]{3,}/g)||[])].filter(w=>!stop.has(w));const ranked=db.cards.filter(c=>c.client===parts[1]&&c.status==='published'&&!c.invalidated).map(c=>{const title=normalize(c.title),body=normalize(c.content);const matches=words.filter(w=>title.includes(w)||body.includes(w));return {c,matches:matches.length,score:matches.reduce((s,w)=>s+(title.includes(w)?4:1),0)}}).filter(x=>words.length&&x.matches>=Math.min(2,words.length)).sort((a,b)=>b.score-a.score);const c=ranked[0]?.c;
    result=put('questions',u,parts[1],{authorId:u.id,question,status:c?'answered':'insufficient',answer:c?c.content:"Je n'ai pas trouvé d'information validée suffisante dans ce dossier. Vous pouvez transmettre cette question à votre chef de mission.",engine:'documentary',...(aiLimitReached?{aiLimitReached}:{}),citations:c?[{cardId:c.id,version:c.version,title:c.title,excerpt:c.content,sourceIds:c.sourceIds}]:[]});
  }else if(parts[0]==='clients'&&parts[2]==='tasks'){
    access(u,parts[1]);result=put('tasks',u,parts[1],{title:text(b.title,300),done:false,ownerId:u.id});
  }else if(parts[0]==='tasks'&&method==='PATCH'){
    const t=access(u,parts[1],'tasks');result=update(t,b.version,{done:!!b.done});
  }else if(parts[0]==='clients'&&parts[2]==='points'){
    access(u,parts[1]);result=put('points',u,parts[1],{title:text(b.title,500),owner:'À attribuer',due:null,status:'open'});audit(u,'Complément demandé',b.title);
  }else if(parts[0]==='points'&&method==='PATCH'){
    role(u,['admin','manager','contributor']);const p=access(u,parts[1],'points');result=update(p,b.version,{status:b.status==='closed'?'closed':'open'});
  }else if(parts[0]==='members'&&method==='PATCH'){
    role(u,['admin']);
    const m=db.users.find(m=>m.id===parts[1]&&m.tenant===u.tenant&&m.active);
    if(!m||m.id===u.id||m.role==='admin')throw new Error('Ce membre ne peut pas être modifié.');
    const access=Array.isArray(b.access)?[...new Set<string>(b.access)]:m.access;
    for(const id of access)if(!db.clients.some(c=>c.id===id&&c.tenant===u.tenant))throw new Error('Dossier invalide.');
    const memberRole=b.role??m.role;
    if(!['manager','contributor','reader'].includes(memberRole))throw new Error('Rôle invalide.');
    result=update(m,b.version,{access,role:memberRole,active:b.active!==false});
    audit(u,'Accès membre modifié',m.name);
  }else if(path==='/invitations'){
    role(u,['admin']);result=put('invites',u,null,{email:text(b.email,254),role:b.role,status:'prepared',expires:new Date(Date.now()+48*3600000).toISOString(),delivery:'not_sent'});audit(u,'Invitation préparée',b.email);
  }else throw new Error('Cette action n’est pas disponible dans la démonstration.');
  persist();return structuredClone(result);
}
export async function demoExport(clientId:string,format:string){
  // Use one committed snapshot for every field. Preparing a PDF can yield
  // while a workflow writes; never replace the workflow's mutable database.
  const snapshot=await committedSnapshot();
  const u=authorize(snapshot);const c=access(u,clientId,'clients',snapshot);
  const cards=snapshot.cards.filter(k=>k.client===clientId&&k.status==='published'&&!k.invalidated);const tasks=snapshot.tasks.filter(k=>k.client===clientId);const points=snapshot.points.filter(k=>k.client===clientId&&k.status==='open');const exportData={product:'Tacivora',demo:true,client:c.name,exportedAt:new Date().toISOString(),cards,tasks,points};
  if(format==='pdf'){
    const{PDFDocument,StandardFonts,rgb}=await import('pdf-lib');const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica);const bold=await pdf.embedFont(StandardFonts.HelveticaBold);let page=pdf.addPage([595,842]),y=786;
    function line(value:string,size=11,heading=false){if(y<64){page=pdf.addPage([595,842]);y=786}page.drawText(value,{x:48,y,size,font:heading?bold:font,color:rgb(.153,.196,.267)});y-=size+8}
    function paragraph(value:string,size=11,heading=false){let text='';for(const word of value.replace(/[’]/g,"'").replace(/[·]/g,'-').split(/\s+/)){if(font.widthOfTextAtSize(text+' '+word,size)>490&&text){line(text,size,heading);text=word}else text+=(text?' ':'')+word}if(text)line(text,size,heading);y-=8}
    paragraph('Tacivora',24,true);paragraph(c.name,18,true);paragraph('Données fictives - fiches publiées uniquement',10);for(const k of cards){paragraph(k.title,14,true);paragraph(k.content);paragraph(`Validée par ${k.validator||'non renseigné'} - version ${k.version}`,9)}paragraph('Checklist de reprise',14,true);for(const t of tasks)paragraph(`[${t.done?'x':' '}] ${t.title}`);paragraph('Points ouverts',14,true);for(const p of points)paragraph(p.title);const bytes=await pdf.save();download(new Blob([bytes as BlobPart],{type:'application/pdf'}),`tacivora-${clientId}.pdf`);
  }else{const md=`# ${c.name}\n\nTacivora - Données fictives\n\n${cards.map(k=>`## ${k.title}\n\n${k.content}\n\nValidée par ${k.validator} - version ${k.version}\nSources : ${k.sourceIds.join(', ')}`).join('\n\n')}\n\n## Checklist\n${tasks.map(t=>`- [${t.done?'x':' '}] ${t.title}`).join('\n')}\n\n## Points ouverts\n\n${points.map(p=>'- '+p.title).join('\n')}`;download(new Blob([format==='json'?JSON.stringify(exportData,null,2):md],{type:format==='json'?'application/json':'text/markdown;charset=utf-8'}),`tacivora-${clientId}.${format}`)}
  await queueWorkflow(()=>{
    const latest=database();
    const actor=user(latest);
    // A profile may have changed while the download was being prepared.
    if(!actor||actor.id!==u.id||actor.tenant!==u.tenant||!actor.access.includes(c.id))return;
    db=latest;audit(actor,'Dossier fictif exporté',c.name);persist();
  },false);
}

let workflowQueue=Promise.resolve();
let stateBarrier=workflowQueue;
function queueWorkflow<T>(run:()=>T|Promise<T>,waitForState=true):Promise<T>{
  const result=workflowQueue.then(run);
  workflowQueue=result.then(()=>{},()=>{});
  if(waitForState)stateBarrier=workflowQueue;
  return result;
}
function committedSnapshot():Promise<Database>{return stateBarrier.then(database);}
export function demoRequest(path:string,method:string,body:unknown):Promise<any>{
  if(path==='/state'&&method==='GET'){
    return committedSnapshot().then(snapshot=>structuredClone(state(authorize(snapshot),snapshot)));
  }
  // An AI proposal only writes a run record, not dossiers or tasks. Reads can
  // continue while it generates. Mutations and profile changes remain ordered.
  return queueWorkflow(()=>demoRequestImpl(path,method,body),!(path==='/ontology/chat'&&method==='POST'));
}
function featureStore(){return{grantNewClient:async(user:Row,clientId:string)=>{user.access=[...new Set([...(user.access||[]),clientId])]},portfolioMembers:async(tenant:string)=>db.users.filter(m=>m.tenant===tenant&&m.active),member:async(id:string,tenant:string)=>db.users.find(m=>m.id===id&&m.tenant===tenant&&m.active)||null,get:async(id:string,kind:string,tenant:string)=>db[kind]?.find(r=>r.id===id&&r.tenant===tenant)||null,list:async(kind:string,tenant:string)=>(db[kind]||[]).filter(r=>r.tenant===tenant),put:async(kind:string,tenant:string,client:string|null,data:Row,id=crypto.randomUUID())=>{db[kind]??=[];const row={...data,id,tenant,client,version:1,created:new Date().toISOString(),updated:new Date().toISOString()};db[kind].unshift(row);return row},update:async(row:Row,version:number,data:Row)=>update(row,version,data),audit:async(user:Row,action:string,target:string,detail='')=>{db.audit??=[];db.audit.unshift({id:crypto.randomUUID(),tenant:user.tenant,client:null,actor:user.name,actorId:user.id,action,target,detail,version:1,created:new Date().toISOString(),updated:new Date().toISOString()})}}}
async function workflowRequest(u:Row,path:string,method:string,b:Row):Promise<{handled:boolean;result?:any}>{const parts=path.split('/').filter(Boolean),store=featureStore(),service=new HandoverService(store,u),before=structuredClone(db);try{let result:any;
if(path==='/ontology/chat'&&method==='POST'){
 const input=ontologyInput(b),snapshot=await ontologySnapshot(store,u,{scope:input.scope});
 const generated=await askPublicAi('demo-ontology-chat',{...b,persona:u.id},AbortSignal.timeout(60000));
 const checked=validateOntologyResult(generated,snapshot,input),run=await saveOntologyRun(store,u,snapshot,input,checked);
 result={...checked,runId:run.id};
}else if(parts[0]==='ontology'&&parts[1]==='runs'){
 const run=await store.get(parts[2],'ontology-runs',u.tenant);if(!run||run.authorId!==u.id)throw Error('Proposition introuvable.');
 const snapshot=await ontologySnapshot(store,u,{scope:run.scope});
 if(parts[3]==='apply'&&method==='POST'){if(b.confirmed!==true)throw Error('Confirmez les modifications.');result=await applyOntologyRun(store,u,run.id,snapshot)}
 else if(method==='GET')result={status:run.status,applied:run.applied,expires:run.expires};else return{handled:false};
}else if(parts[0]==='clients'&&parts[2]==='agent-actions'&&method==='POST')result=await service.applyAgentPlan(parts[1],b);
else if(parts[0]==='clients'&&parts[2]==='agent-participants'&&method==='GET')result=await service.agentParticipants(parts[1]);
else if(path==='/vat/portfolio-import'&&method==='POST')result=await service.importVatPortfolio(b);
else if(parts[0]==='campaigns'&&parts[2]==='vat-covers'&&method==='POST')result=await service.scheduleVatCover(parts[1],b);
else if(parts[0]==='campaigns'&&parts[2]==='participants'&&method==='PATCH')result=await service.setCampaignParticipants(parts[1],b);
else if(parts[0]==='vat-covers'&&parts.length===5&&parts[2]==='entries'&&parts[4]==='follow-up'&&method==='POST')result=await service.createVatFollowUp(parts[1],parts[3],b);
else if(parts[0]==='vat-covers'&&parts.length===2&&method==='PATCH')result=await service.updateVatCover(parts[1],b);
else if(parts[0]==='clients'&&parts[2]==='handover-plan'&&method==='PUT')result=await service.savePlan(parts[1],b);
else if(parts[0]==='clients'&&parts[2]==='instructions'&&parts.length===3&&method==='POST')result=await service.captureInstruction(parts[1],b);
else if(parts[0]==='clients'&&parts[2]==='handover'){const id=parts[1];if(method==='GET'&&parts.length===3)result=await service.report(id);else if(method==='POST'&&parts[3]==='questions')result=await service.ask(id,b);else if(method==='POST'&&parts[3]==='receive')result=await service.receive(id,b);else if(method==='POST'&&parts[3]==='resolve')result=await service.resolveFinding(id,b);else return{handled:false};
}else if(parts[0]==='handover'&&parts[1]==='questions'&&method==='POST'){if(parts[3]==='answer')result=await service.answer(parts[2],b);else if(parts[3]==='close')result=await service.closeQuestion(parts[2],b);else return{handled:false};
}else if(parts[0]==='sources'&&parts[2]==='content'&&method==='PATCH')result=await service.replaceSource(parts[1],b);
else if(parts[0]==='sources'&&parts[2]==='history'&&method==='GET')result=await service.sourceHistory(parts[1]);
else if(parts[0]==='clients'&&parts[2]==='source-passages'&&method==='GET')result=await service.dossierPassages(parts[1]);
else if(parts[0]==='sources'&&parts[2]==='passages'&&method==='GET')result=await service.sourcePassages(parts[1]);
else if(parts[0]==='sources'&&parts[2]==='passages'&&method==='POST')result=await service.saveSourcePassage(parts[1],b);
else if(parts[0]==='source-passages'&&parts.length===2&&method==='PATCH')result=await service.updateSourcePassage(parts[1],b,b.remove===true);
else if(parts[0]==='cards'&&parts[2]==='publish'&&method==='POST')result=await service.publish(parts[1],b);
else if(parts[0]==='cards'&&parts[2]==='archive'&&method==='POST')result=await service.archiveCard(parts[1],b);
else if(parts[0]==='clients'&&parts[2]==='connector'){await service.client(parts[1]);role(u,['admin','manager']);result={available:false,provider:'microsoft',reason:'La démonstration utilise des données fictives. Autorisez le dossier Microsoft du cabinet dans un espace partagé pour le connecter.'};
}else if(path==='/imports'&&method==='POST'){role(u,['admin','manager','contributor']);if(!Array.isArray(b.documents)||!b.documents.length||b.documents.length>20)throw new Error('Choisissez entre 1 et 20 documents.');const documents:Row[]=[];let chars=0;for(const d of b.documents){if(!['txt','md','pdf','docx'].includes(d.type))throw new Error('Format non pris en charge.');chars+=d.content?.length||0;if(chars>600000)throw new Error('Lot de documents trop volumineux.');await service.client(d.clientId)}for(const d of b.documents)documents.push(...(await service.importTexts(d.clientId,[{name:d.name,type:d.type,content:d.content}])).documents);result={documents};
}else if(parts[0]==='clients'&&parts[2]==='interview'&&method==='PUT'){await service.client(parts[1]);role(u,['admin','manager','contributor']);const answers:Record<string,string>={};for(const block of BLOCKS){const v=b.answers?.[block.key]||'';if(typeof v!=='string'||v.length>10000)throw new Error('Réponse trop longue.');answers[block.key]=v}const old=db.interviews.find(i=>i.client===parts[1]&&i.authorId===u.id),previous=old?structuredClone(old):undefined,followupAnswers=cleanFollowups(b.followupAnswers===undefined?old?.followupAnswers:b.followupAnswers);const selectedTemplate=templateId(b.templateId??old?.templateId??'general'),templateVersion=INTERVIEW_TEMPLATES[selectedTemplate].version;result=old?update(old,b.version,{answers,followupAnswers,templateId:selectedTemplate,templateVersion}):await store.put('interviews',u.tenant,parts[1],{authorId:u.id,answers,followupAnswers,templateId:selectedTemplate,templateVersion});await service.syncInterview(previous,result);
}else return{handled:false};return{handled:true,result}}catch(error){db=before;throw error}}
