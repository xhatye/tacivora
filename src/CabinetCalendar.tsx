import {useState} from 'react';
import {ArrowUpRight,CalendarDays,ChevronLeft,ChevronRight} from 'lucide-react';
import type {dashboardModel,Priority} from './dashboard-model';
import type {State,View} from './types';

export type CalendarEntry={id:string;date:string;label:string;detail:string;open:()=>void};
export function calendarEntries(
  data:State,model:ReturnType<typeof dashboardModel>,
  navigate:(view:View,client?:string,tab?:string,planId?:string)=>void,open:(item:Priority)=>void,
):CalendarEntry[]{
  const scope=new Map(data.clients.map(client=>[client.id,client.name]));
  const campaigns=new Map(model.active.map(campaign=>[campaign.id,campaign]));
  return [
    ...model.upcoming.flatMap(campaign=>campaign.due?[{
      id:'campaign:'+campaign.id,date:campaign.due.slice(0,10),label:campaign.name,detail:'Passation',
      open:()=>navigate('campaigns',undefined,campaign.id),
    }]:[]),
    ...model.queue.flatMap(item=>item.due?[{
      id:item.id,date:item.due.slice(0,10),label:item.title,detail:item.clientName,open:()=>open(item),
    }]:[]),
    ...(data.handoverPlans??[]).flatMap(plan=>{
      if(!plan.client||!plan.vat?.deadline||!campaigns.get(plan.campaignId)?.clientIds.includes(plan.client))return [];
      const clientName=scope.get(plan.client);
      if(!clientName)return [];
      return [{
        id:'vat:'+plan.id,date:plan.vat.deadline.slice(0,10),label:clientName,detail:'Reprise TVA',
        open:()=>navigate('vat',undefined,undefined,plan.id),
      }];
    }),
  ];
}
const dayLabel=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const monthLabel=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'});
const parisDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'});
const iso=(date:Date)=>date.toISOString().slice(0,10);

export default function CabinetCalendar({entries,expanded=false,onExpand}:{
  entries:CalendarEntry[];expanded?:boolean;onExpand?:()=>void;
}){
  const today=parisDate.format(new Date());
  const [month,setMonth]=useState(today.slice(0,7));
  const [selected,setSelected]=useState(today);
  const first=new Date(month+'-01T00:00:00Z');
  const offset=(first.getUTCDay()+6)%7;
  const days=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  const byDate=new Map<string,CalendarEntry[]>();
  for(const entry of entries){
    byDate.set(entry.date,[...(byDate.get(entry.date)??[]),entry]);
  }
  const scheduled=[...byDate.keys()].filter(date=>date.startsWith(month)).sort();
  const selectedEntries=byDate.get(selected)??[];
  function move(by:number){
    const next=iso(new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+by,1)));
    setMonth(next.slice(0,7));
    setSelected(next);
  }
  return <section className="op-panel cabinet-calendar" data-expanded={expanded||undefined} aria-label="Calendrier des échéances">
    {!expanded&&<header><div><h2><CalendarDays size={17}/> Calendrier des échéances</h2><p>Passations, dossiers TVA et points ouverts</p></div>
      {onExpand&&<button type="button" className="cabinet-calendar-expand" onClick={onExpand} aria-label="Ouvrir le calendrier complet" title="Ouvrir le calendrier complet"><ArrowUpRight size={17}/></button>}
    </header>}
    <div className="cabinet-calendar-body">
      <div className="cabinet-calendar-month">
        <div className="cabinet-calendar-title">
          <strong aria-live="polite">{monthLabel.format(first)}</strong>
          <button type="button" onClick={()=>{setMonth(today.slice(0,7));setSelected(today)}}>Aujourd’hui</button>
          <button type="button" aria-label="Mois précédent" onClick={()=>move(-1)}><ChevronLeft size={17}/></button>
          <button type="button" aria-label="Mois suivant" onClick={()=>move(1)}><ChevronRight size={17}/></button>
        </div>
        <div className="cabinet-calendar-grid" role="group" aria-label={`Dates de ${monthLabel.format(first)}`}>
          {['Lun.','Mar.','Mer.','Jeu.','Ven.','Sam.','Dim.'].map(day=><span key={day} className="cabinet-calendar-weekday">{day}</span>)}
          {Array.from({length:offset},(_,i)=><span key={`blank-${i}`} aria-hidden="true"/>)}
          {Array.from({length:days},(_,index)=>{
            const day=index+1;
            const date=`${month}-${String(day).padStart(2,'0')}`;
            const count=byDate.get(date)?.length??0;
            return <button type="button" key={date} aria-pressed={selected===date} aria-current={date===today?'date':undefined} data-has-deadlines={count>0||undefined}
              aria-label={`${dayLabel.format(new Date(date))}, ${count} échéance${count===1?'':'s'}`} onClick={()=>setSelected(date)}>
              {day}{count>0&&<i aria-hidden="true"/>}
            </button>;
          })}
        </div>
      </div>
      <div className="cabinet-calendar-agenda">
        <h3 aria-live="polite">{dayLabel.format(new Date(selected))}</h3>
        {selectedEntries.length?<ul>{selectedEntries.map(entry=><li key={entry.id}>
          <button type="button" onClick={entry.open}><span><strong>{entry.label}</strong><small>{entry.detail}</small></span><ArrowUpRight size={15}/></button>
        </li>)}</ul>:<p>Aucune échéance ce jour.</p>}
        {!selectedEntries.length&&scheduled.length>0&&<button type="button" className="cabinet-calendar-jump"
          onClick={()=>setSelected(scheduled.find(date=>date>=selected)??scheduled[0])}>Voir une date avec des échéances <ArrowUpRight size={13}/></button>}
      </div>
    </div>
  </section>;
}
