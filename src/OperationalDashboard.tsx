import {useId,useMemo,useRef,useState} from 'react';
import {Plus,Search} from 'lucide-react';
import ActivationChecklist from './ActivationChecklist';
import PortfolioHandover from './PortfolioHandover';
import {dashboardModel} from './dashboard-model';
import {filterWork,labels,operationalQueue,type WorkItem} from './operational-queue';
import CabinetCalendar,{calendarEntries} from './CabinetCalendar';
import {Button,dateFr} from './ui';
import type {State,View,Card,Client} from './types';
import './cabinet-pilotage.css';
import './operational-dashboard.css';

type Props={
 data:State;
 navigate:(view:View,client?:string,tab?:string,planId?:string)=>void;
 onCreate:()=>void;
 onCard:(card:Card)=>void;
 onInterview:(client:Client)=>void;
 onCalendar?:()=>void;
 mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<any>;
};

const PAGE_SIZE=8;

export default function OperationalDashboard({data,navigate,onCreate,onCard,onInterview,onCalendar,mutate}:Props){
 const [filter,setFilter]=useState('all'),[query,setQuery]=useState(''),[limit,setLimit]=useState(PAGE_SIZE);
 const queueId=useId();
 const queueToggle=useRef<HTMLButtonElement>(null);
 const model=useMemo(()=>dashboardModel(data),[data]);
 const rows=useMemo(()=>operationalQueue(data,model),[data,model]);
 const queue=filterWork(rows,filter,query);
 const expanded=limit>PAGE_SIZE;
 const manager=data.user.role==='admin'||data.user.role==='manager';
 const events=data.user.role==='admin'?data.audit.slice().sort((a,b)=>b.created.localeCompare(a.created)).slice(0,4):[];
 const recent=data.clients.slice().sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,4);
 const filters=[['all','Tout'],['late','En retard'],...Object.entries(labels)];
 function open(item:WorkItem){
   const card=data.cards.find(c=>c.id===item.cardId);
   if(card)onCard(card);
   else if(item.kind==='vat')navigate('vat',undefined,undefined,item.planId);
   else if(item.campaignId)navigate('campaigns',undefined,item.campaignId);
   else if(item.clientId)navigate('clients',item.clientId,item.kind==='task'?'checklist':item.kind==='handover'?'handover':'summary');
 }
 return <div className="ops-board page-enter">
   <header className="ops-head"><h1>Suivi du cabinet</h1>
     {manager&&<Button onClick={onCreate}><Plus size={16}/>Créer une passation</Button>}
   </header>
   {!data.demo&&data.campaigns.some(c=>c.teamPending)&&<div className="inline-notice"><p>Complétez les participants des passations avant leur transmission.</p><Button variant="secondary" onClick={()=>navigate('settings')}>Gérer l’équipe</Button></div>}
   <ActivationChecklist data={data} navigate={navigate} onInterview={onInterview} onPrepare={client=>mutate('/clients/'+client.id+'/generate','POST',{engine:client.dataScope==='fictional'&&data.ai?.enabled?'ai':'documentary'},'Première fiche préparée.')}/>
   <div className="ops-layout">
     <section className="ops-ledger" aria-labelledby="ops-title">
       <header><h2 id="ops-title">À traiter <span aria-live="polite">{queue.length}</span></h2>
         <label className="ops-search"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Filtrer par dossier, sujet ou personne" placeholder="Dossier, sujet, personne" value={query} onChange={e=>{setQuery(e.target.value);setLimit(PAGE_SIZE)}}/></label>
         <select aria-label="Filtrer les priorités" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(PAGE_SIZE)}}>
           {filters.filter(([key])=>key==='all'||key===filter||rows.some(row=>row.kind===key||key==='late'&&row.overdue)).map(([key,text])=><option key={key} value={key}>{text}</option>)}
         </select>
       </header>
       {!!queue.length&&<div aria-hidden="true" className="ops-labels"><span>Intervention</span><span>Personne / suivi</span><span>Échéance</span></div>}
       <ul id={queueId}>{queue.slice(0,limit).map(item=><li key={item.id}>
         <button type="button" className="ops-row" onClick={()=>open(item)}>
           <span><small data-risk={item.overdue||item.kind==='blocker'}>{labels[item.kind]}</small>
             <strong>{item.title}</strong><span>{item.clientName}</span></span>
           <span>{item.owner||'À attribuer'}</span>
           <span data-risk={item.overdue}>{item.due?<time dateTime={item.due}>{dateFr(item.due)}</time>:'Sans date'}{item.overdue&&<small>En retard</small>}</span>
         </button>
       </li>)}</ul>
       {!queue.length&&<div className="ops-empty" role="status">{rows.length?<><p>Aucun résultat pour ces critères.</p><button onClick={()=>{setFilter('all');setQuery('')}}>Effacer les filtres</button></>:<><p>Aucune intervention en attente.</p><button onClick={()=>navigate('clients')}>Voir les dossiers</button></>}</div>}
       {expanded&&limit<queue.length&&<button type="button" className="ops-more" aria-controls={queueId} onClick={()=>{
         if(limit+PAGE_SIZE>=queue.length)queueToggle.current?.focus();
         setLimit(n=>n+PAGE_SIZE);
       }}>Afficher la suite ({queue.length-limit})</button>}
       {queue.length>PAGE_SIZE&&<button type="button" className="ops-more" ref={queueToggle} aria-controls={queueId} aria-expanded={expanded} onClick={()=>setLimit(expanded?PAGE_SIZE:2*PAGE_SIZE)}>
         {expanded?'Afficher moins':`Afficher la suite (${queue.length-limit})`}
       </button>}
     </section>
     <aside className="ops-side" aria-label="Contexte du cabinet">
       <section><header><h2>Passations en cours</h2><button onClick={()=>navigate('campaigns')}>Toutes</button></header>
         {model.upcoming.slice(0,4).map(c=><button key={c.id} onClick={()=>navigate('campaigns',undefined,c.id)}>
           <strong>{c.name}</strong><span>{c.status} · <span data-risk={c.overdue}>{c.due?dateFr(c.due):'Sans échéance'}</span></span>
           <span>Reprise · {data.members.find(m=>m.id===c.readerId)?.name||'À attribuer'}</span>
         </button>)}
         {!model.upcoming.length&&<p>Aucune passation en cours.</p>}
       </section>
       <section><h2>{events.length?'Activité récente':'Derniers dossiers modifiés'}</h2>
         {events.length?events.map(e=><div key={e.id}><strong>{e.action}</strong><span>{e.target}</span><span>{e.actor} · {dateFr(e.created)}</span></div>):
           recent.map(c=><button key={c.id} onClick={()=>navigate('clients',c.id)}><strong>{c.name}</strong><span>{c.owner} · {dateFr(c.updated)}</span></button>)}
         {!events.length&&!recent.length&&<p>Aucun dossier disponible.</p>}
       </section>
       <button className="ops-calendar" onClick={onCalendar}>Calendrier des échéances</button>
     </aside>
   </div>
   <PortfolioHandover onVat={()=>navigate('campaigns',undefined,'vat')} data={data} onOpen={(id,tab)=>navigate('clients',id,tab)}/>
   <details className="ops-dates"><summary>Consulter le calendrier</summary>
     <CabinetCalendar entries={calendarEntries(data,model,navigate,open)} onExpand={onCalendar}/>
   </details>
 </div>;
}
