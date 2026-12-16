import type {State,Campaign,Card,HandoverPlan} from './types.ts';
import {campaignRows} from './workflow-model.ts';
import {parisToday} from './vat-portfolio.ts';
export function hasPersonalVat(data: State) {
 const today=parisToday();
 const replacements=new Set((data.vatCovers||[]).filter(cover=>cover.replacementId===data.user.id&&!cover.returnedAt&&cover.end>=today).map(cover=>cover.planId));
 return (data.handoverPlans || []).some(plan => plan.vat && data.campaigns.some(campaign =>
  campaign.id === plan.campaignId && campaign.clientIds.includes(plan.client || '') &&
  !['clôturée','archivée'].includes(campaign.status) &&
  (plan.ownerId === data.user.id || campaign.readerId === data.user.id || replacements.has(plan.id)),
 ));
}
export type WorkbenchFilter='all'|'missing'|'blocked'|'review'|'late'|'vat'|'vat-priority'|'vat-incomplete';
const parisDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'});
export function vatSourceCard(plan:HandoverPlan|undefined,cards:Card[]){
 return cards.find(card=>card.id===plan?.vat?.cardId&&card.client===plan?.client&&card.status==='published'&&!card.invalidated);
}
export function vatMissingDetails(plan:HandoverPlan|undefined,card?:Card){
 if(!plan?.vat||plan.vat.completed)return [];
 const {vat}=plan;
 const required=[
  [vat.period,'Période de TVA'],
  [vat.deadline,'Échéance confirmée'],
  [plan.ownerId,'Responsable'],
  [plan.nextAction,'Prochaine action'],
  [vat.lastCheck,'Dernier contrôle'],
  [card,'Fiche validée à consulter'],
 ] as const;
 return required.filter(([value])=>!value).map(([,label])=>label);
}
export function vatStatus(plan?:HandoverPlan,today=parisDate.format(new Date())){
 const vat=plan?.vat;
 if(!vat||vat.completed)return null;
 if(vat.deadline){
  const days=(Date.parse(vat.deadline)-Date.parse(today))/86400000;
  if(days<0)return {rank:0,label:'Échéance dépassée'};
  if(days<=7)return {rank:1,label:days===0?'Échéance aujourd’hui':'Échéance dans les 7 jours'};
 }
 if(!vat.period||!vat.deadline)return {rank:2,label:'Période ou échéance à confirmer'};
 if(vat.documentStatus==='review')return {rank:3,label:'Pièces à vérifier'};
 if(vat.missingDocuments&&vat.documentStatus!=='received')return {rank:3,label:'Pièces manquantes'};
 if(!plan?.ownerId||!plan.nextAction||!vat.lastCheck)return {rank:4,label:'Reprise à compléter'};
 return null;
}
export function vatPriorityCount(plans:HandoverPlan[]|undefined,campaigns:Campaign[]){
 const active=new Set(campaigns.filter(c=>!['clôturée','archivée'].includes(c.status)).map(c=>c.id));
 return new Set((plans||[]).filter(plan=>active.has(plan.campaignId)&&vatStatus(plan)).map(plan=>plan.client)).size;
}
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
export function vatCardExcerpt(content:string,context:string[]){
 const rules=new Set(normalize(context.join(' ')).match(/[a-z0-9]{5,}/g)||[]);
 const sentences=content.trim().split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
 const score=(sentence:string)=>[...new Set(normalize(sentence).match(/[a-z0-9]{5,}/g)||[])].filter(word=>rules.has(word)).length;
 const best=sentences.reduce((selected,sentence)=>score(sentence)>score(selected)?sentence:selected,sentences[0]||'');
 return best.length>540?best.slice(0,539).replace(/\s+\S*$/,'')+'…':best;
}
export function vatDeadlineProposal(card:Card|undefined){
 const matches=Array.from(card?.content.matchAll(/(?:échéance(?: de)? TVA|date limite (?:de )?TVA)\s*(?::|est le|au)?\s*(\d{1,2})[/.](\d{1,2})[/.](\d{4})(?!\d)/giu)||[]);
 if(matches.length!==1)return null;
 const [quote,day,month,year]=matches[0];
 const date=year+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0');
 const time=Date.parse(date);
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date?{date,quote}:null;
}
export function portfolioRows(data:State,campaign:Campaign,{query='',owner='all',filter='all',sort='due'}:{query?:string;owner?:string;filter?:WorkbenchFilter;sort?:string}={}){
 const q=normalize(query.trim());
 const today=parisDate.format(new Date());
 const rows=campaignRows(data,campaign).filter(r=>{
  const {client,plan}=r;
  const searchable=[client.name,client.reference,plan?.nextAction,plan?.blocker,plan?.vat?.period,plan?.vat?.missingDocuments].filter(Boolean).join(' ');
  if(q&&!normalize(searchable).includes(q))return false;
  if(owner!=='all'&&(owner==='unassigned'?!!plan?.ownerId:plan?.ownerId!==owner))return false;
  if(filter==='vat-incomplete')return vatMissingDetails(plan,vatSourceCard(plan,data.cards)).length>0;
  const matches={all:true,blocked:r.blocked,review:r.review>0,late:r.overdue,missing:r.missing,vat:!!plan?.vat,'vat-priority':!!vatStatus(plan,today)};
  return matches[filter];
 });
 const name=(a:typeof rows[number],b:typeof rows[number])=>a.client.name.localeCompare(b.client.name,'fr');
 return rows.sort((a,b)=>{
  if(sort==='name')return name(a,b);
  if(sort==='review')return b.review-a.review||name(a,b);
  if(filter==='vat'||filter==='vat-priority'||filter==='vat-incomplete'){
   const rank=(p?:HandoverPlan)=>vatStatus(p,today)?.rank??(p?.vat?.completed?6:5);
   return rank(a.plan)-rank(b.plan)||(a.plan?.vat?.deadline||'9999').localeCompare(b.plan?.vat?.deadline||'9999')||name(a,b);
  }
  return (a.due||'9999').localeCompare(b.due||'9999')||name(a,b);
 });
}
export function workbenchCounts(data:State){const visible=new Set(data.clients.map(c=>c.id));const cards=data.cards.filter(c=>c.status!=='archived'&&(!c.client||visible.has(c.client)));return {clients:data.clients.length,published:cards.filter(c=>c.status==='published'&&!c.invalidated).length,review:cards.filter(c=>c.status!=='published'||c.invalidated).length,questions:(data.handoverQuestions||[]).filter(q=>q.status!=='closed'&&!!q.client&&visible.has(q.client)&&(!data.user||q.authorId===data.user.id||(data.user.role!=='reader'&&q.status==='open'))).length};}

// Tasks without a campaign belong to the client. Replacement journals, by
// contrast, are attached to a specific handover plan and must not cross over.
export function vatPlanActivity(data: State, plan?: HandoverPlan) {
 if (!plan?.client) return {tasks: [], covers: []};
 const tasks = data.tasks.filter(task => task.client === plan.client && task.ownerId === data.user.id &&
   (!task.campaignId || task.campaignId === plan.campaignId));
 const covers = (data.vatCovers || []).filter(cover => cover.client === plan.client &&
   cover.campaignId === plan.campaignId && cover.planId === plan.id);
 return {tasks, covers};
}
