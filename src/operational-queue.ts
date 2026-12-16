import type {State} from './types.ts';
import type {dashboardModel,Priority} from './dashboard-model.ts';

export type WorkItem=Omit<Priority,'kind'>&{
 kind:Priority['kind']|'blocker'|'plan'|'vat';
 campaignId?:string;
 planId?:string;
};
export const labels={
 review:'Consigne à relire',point:'Point à clarifier',task:'Action de reprise',
 refresh:'Revue échue',handover:'Question de reprise',blocker:'Reprise bloquée',
 plan:'Prochaine action',vat:'Pièces TVA attendues'
};

const parisDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'});
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export function operationalQueue(data:State,model:ReturnType<typeof dashboardModel>,now=new Date()):WorkItem[]{
 const clients=new Map(data.clients.map(c=>[c.id,c]));
 const active=new Map(model.active.map(c=>[c.id,c]));
 const members=new Map(data.members.map(m=>[m.id,m.name]));
 const today=parisDay.format(now);
 const rows:WorkItem[]=model.queue.map(row=>({...row,rank:row.overdue?1:row.rank===0?2:row.due?3:row.rank+4}));
 for(const plan of data.handoverPlans??[]){
   const campaign=active.get(plan.campaignId);
   const client=plan.client&&clients.get(plan.client);
   if(!client||!campaign?.clientIds.includes(client.id))continue;
   const owner=members.get(plan.ownerId)||'À attribuer';
   function append(kind:'blocker'|'plan'|'vat',title:string,due?:string|null){
     if(!client||!title.trim())return;
     const overdue=!!due&&due.slice(0,10)<today;
     rows.push({id:kind+':'+plan.id,kind,title,clientName:client.name,clientId:client.id,
       owner,planId:plan.id,campaignId:plan.campaignId,due,overdue,
       rank:kind==='blocker'?0:overdue?1:due?3:4});
   }
   if(plan.blocker?.trim())append('blocker',plan.blocker,plan.due);
   else if(plan.nextAction)append('plan',plan.nextAction,plan.due);
   const vat=plan.vat;
   if(vat&&!vat.completed&&vat.documentStatus!=='received'&&vat.missingDocuments?.trim())
     append('vat',vat.missingDocuments,vat.deadline);
 }
 return rows.sort((a,b)=>a.rank-b.rank||(a.due||'9999').localeCompare(b.due||'9999')||a.clientName.localeCompare(b.clientName,'fr'));
}

export function filterWork(rows:WorkItem[],filter:string,query:string){
 const term=normalize(query);
 return rows.filter(row=>(filter==='all'||row.kind===filter||(filter==='late'&&row.overdue))
   &&normalize([row.title,row.clientName,row.owner,labels[row.kind]].join(' ')).includes(term));
}
