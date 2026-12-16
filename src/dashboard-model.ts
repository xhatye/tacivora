import {BLOCKS} from './types.ts';
import type {State} from './types.ts';

export type Priority={id:string;kind:'review'|'point'|'task'|'refresh'|'handover';title:string;clientId:string|null;clientName:string;owner:string;due?:string|null;cardId?:string;overdue:boolean;rank:number};
function dateStamp(value?:string|null){if(!value)return null;const stamp=Date.parse(value.slice(0,10)+'T00:00:00Z');return Number.isFinite(stamp)?stamp:null}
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
 const memberNames=new Map(data.members.map(member=>[member.id,member.name]));
 const queue:Priority[]=[];
 const context=(client:string|null)=>({clientId:client,clientName:client?clients.get(client)?.name||'Dossier inaccessible':'Cabinet'});
 if(writable)for(const c of [...invalid,...pending])queue.push({id:'card:'+c.id,kind:'review',title:c.title,...context(c.client),owner:c.author,cardId:c.id,due:null,overdue:false,rank:c.invalidated?0:3});
 if(writable)for(const c of valid.filter(c=>isOverdue(c.reviewDue)))queue.push({id:'refresh:'+c.id,kind:'refresh',title:c.title,...context(c.client),owner:c.validator||c.author,cardId:c.id,due:c.reviewDue,overdue:true,rank:2});
 for(const p of points)queue.push({id:'point:'+p.id,kind:'point',title:p.title,...context(p.client),owner:p.owner,due:p.due,overdue:isOverdue(p.due),rank:isOverdue(p.due)?1:4});
 for(const t of tasks)queue.push({id:'task:'+t.id,kind:'task',title:t.title,...context(t.client),owner:memberNames.get(t.ownerId)||'À attribuer',overdue:false,rank:5});
 for(const q of data.handoverQuestions||[])if(q.client&&clients.has(q.client)&&q.status!=='closed'&&(q.authorId===data.user.id||writable&&q.status==='open'))queue.push({id:'handover:'+q.id,kind:'handover',title:q.question,...context(q.client),owner:q.authorId===data.user.id?(q.status==='answered'?'Votre confirmation attendue':'Réponse de l’équipe attendue'):q.author,overdue:false,rank:q.status==='answered'?1:2});
 queue.sort((a,b)=>a.rank-b.rank||(dateStamp(a.due)??Infinity)-(dateStamp(b.due)??Infinity)||a.title.localeCompare(b.title,'fr'));
 // The assistant and the operations view share this projection. Index each
 // visible object once instead of rescanning all records for every dossier.
 const totals=new Map(data.clients.map(client=>[client.id,{
   client,valid:0,pending:0,points:0,tasks:0,categories:new Set<string>()
 }]));
 for(const card of valid){
   const row=card.client&&totals.get(card.client);
   if(!row)continue;
   row.valid++;
   if(BLOCKS.some(block=>block.key===card.category))row.categories.add(card.category);
 }
 for(const item of [...invalid,...pending])if(item.client)totals.get(item.client)!.pending++;
 for(const point of points)totals.get(point.client!)!.points++;
 for(const task of tasks)totals.get(task.client!)!.tasks++;
 const dossiers=Array.from(totals.values(),({categories,...row})=>({
   ...row,covered:categories.size,total:BLOCKS.length,coverage:Math.round(categories.size/BLOCKS.length*100)
 })).sort((a,b)=>(b.points+b.pending)-(a.points+a.pending)||a.client.name.localeCompare(b.client.name,'fr'));
 const upcoming=active.map(c=>({...c,overdue:isOverdue(c.due)})).sort((a,b)=>(dateStamp(a.due)??Infinity)-(dateStamp(b.due)??Infinity));
 return{valid,pending,invalid,points,tasks,active,queue,dossiers,upcoming,totalCards:valid.length+pending.length+invalid.length};
}
