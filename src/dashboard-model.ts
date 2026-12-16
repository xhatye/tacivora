import {BLOCKS} from './types.ts';
import type {State} from './types.ts';

export type Priority={id:string;kind:'review'|'point'|'task'|'refresh'|'handover';title:string;clientId:string|null;clientName:string;owner:string;due?:string|null;cardId?:string;overdue:boolean;rank:number};
export function deadlineDay(value?:string|null){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value))return null;
  const day=value.slice(0,10),parsed=new Date(day+'T00:00:00Z');
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===day?day:null;
}
const deadlineLabel=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'});
export function formatDeadline(day:string){return deadlineLabel.format(new Date(day+'T00:00:00Z'))}
function dateStamp(value?:string|null){const day=deadlineDay(value);return day?Date.parse(day+'T00:00:00Z'):null}
export function dashboardModel(data:State,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=(type:string)=>parts.find(p=>p.type===type)?.value;
 const today=Date.parse(`${part('year')}-${part('month')}-${part('day')}T00:00:00Z`);
 const isOverdue=(due?:string|null)=>{const stamp=dateStamp(due);return stamp!==null&&stamp<today};
 const writable=data.user.role!=='reader',clients=new Map(data.clients.map(c=>[c.id,c]));
 const cards=data.cards.filter(c=>c.status!=='archived'&&(!c.client||clients.has(c.client)));
 const valid=cards.filter(c=>c.status==='published'&&!c.invalidated);
 const invalid=writable?cards.filter(c=>c.invalidated):[];
 const pending=writable?cards.filter(c=>c.status!=='published'&&!c.invalidated):[];
 const active=data.campaigns.filter(c=>!['clôturée','archivée'].includes(c.status));
 const points=data.points.filter(p=>p.status==='open'&&!!p.client&&clients.has(p.client));
 const tasks=data.tasks.filter(t=>!t.done&&!!t.client&&clients.has(t.client));
 const queue:Priority[]=[];
 const context=(client:string|null)=>({clientId:client,clientName:client?clients.get(client)?.name||'Dossier inaccessible':'Cabinet'});
 if(writable)for(const c of [...invalid,...pending])queue.push({id:'card:'+c.id,kind:'review',title:c.title,...context(c.client),owner:c.author,cardId:c.id,due:null,overdue:false,rank:c.invalidated?0:3});
 if(writable)for(const c of valid.filter(c=>isOverdue(c.reviewDue)))queue.push({id:'refresh:'+c.id,kind:'refresh',title:c.title,...context(c.client),owner:c.validator||c.author,cardId:c.id,due:c.reviewDue,overdue:true,rank:2});
 for(const p of points)queue.push({id:'point:'+p.id,kind:'point',title:p.title,...context(p.client),owner:p.owner,due:p.due,overdue:isOverdue(p.due),rank:isOverdue(p.due)?1:4});
 for(const t of tasks){
  const due=deadlineDay(t.due),overdue=isOverdue(due);
  queue.push({id:'task:'+t.id,kind:'task',title:t.title,...context(t.client),owner:data.members.find(m=>m.id===t.ownerId)?.name||'À attribuer',due,overdue,rank:overdue?1:5});
 }
 for(const q of data.handoverQuestions||[])if(q.client&&clients.has(q.client)&&q.status!=='closed'&&(q.authorId===data.user.id||writable&&q.status==='open'))queue.push({id:'handover:'+q.id,kind:'handover',title:q.question,...context(q.client),owner:q.authorId===data.user.id?(q.status==='answered'?'Votre confirmation attendue':'Réponse de l’équipe attendue'):q.author,overdue:false,rank:q.status==='answered'?1:2});
 queue.sort((a,b)=>a.rank-b.rank||(dateStamp(a.due)??Infinity)-(dateStamp(b.due)??Infinity)||a.title.localeCompare(b.title,'fr'));
 const dossiers=data.clients.map(client=>{const own=cards.filter(c=>c.client===client.id),published=valid.filter(c=>c.client===client.id);const covered=new Set(published.map(c=>c.category).filter(k=>BLOCKS.some(b=>b.key===k)));return{client,valid:published.length,pending:writable?own.filter(c=>c.status!=='published'||c.invalidated).length:0,points:points.filter(p=>p.client===client.id).length,tasks:tasks.filter(t=>t.client===client.id).length,covered:covered.size,total:BLOCKS.length,coverage:Math.round(covered.size/BLOCKS.length*100)}}).sort((a,b)=>(b.points+b.pending)-(a.points+a.pending)||a.client.name.localeCompare(b.client.name,'fr'));
 const upcoming=active.map(c=>({...c,overdue:isOverdue(c.due)})).sort((a,b)=>(dateStamp(a.due)??Infinity)-(dateStamp(b.due)??Infinity));
 return{valid,pending,invalid,points,tasks,active,queue,dossiers,upcoming,totalCards:valid.length+pending.length+invalid.length};
}
