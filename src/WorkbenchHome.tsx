import {useState} from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import {Activity,CalendarDays,ChartNoAxesCombined,Check,ClipboardList,FileText,LayoutDashboard,MessageSquare,ShieldCheck} from 'lucide-react';
import HomeSearch from './HomeSearch';
import type {HomeQuestion} from './home-search';
import OperationalDashboard from './OperationalDashboard';
import WorkspaceInsights from './WorkspaceInsights';
import WorkspaceOverviewCharts from './WorkspaceOverviewCharts';
import CabinetCalendar,{calendarEntries} from './CabinetCalendar';
import {dashboardModel,deadlineDay,formatDeadline,type Priority} from './dashboard-model';
import {Badge,Button,Heading,dateFr} from './ui';
import type {Card,Client,State,View} from './types';
import {visibleKnowledge} from './workspace-views';

type Props = {
  data:State;
  initialTab?:string;
  navigate:(view:View,client?:string,tab?:string,planId?:string)=>void;
  onCreate:()=>void;
  onCard:(card:Card)=>void;
  onInterview:(client:Client)=>void;
  onAsk:(question:HomeQuestion)=>void;
  onSource:(id:string)=>void;
  onNewClient:()=>void;
  mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<any>;
};
const priorityLabels = {review:'Relecture',point:'Point ouvert',task:'Action de reprise',refresh:'Revue échue',handover:'Question'};
const tabs = [
  {id:'home', label:'Vue d’ensemble', Icon:LayoutDashboard},
  {id:'operations', label:'Suivi du cabinet', Icon:Activity},
  {id:'insights', label:'Indicateurs', Icon:ChartNoAxesCombined},
  {id:'calendar', label:'Calendrier', Icon:CalendarDays},
] as const;

export default function WorkbenchHome(props:Props) {
  const {data,navigate,onCard,onNewClient,onAsk,onSource} = props;
  const [tab,setTab] = useState<typeof tabs[number]['id']>(()=>tabs.find(item=>item.id===props.initialTab)?.id??'home');
  const [queueFilter,setQueueFilter] = useState('all');
  const writable = data.user.role!=='reader';
  const model = dashboardModel(data);
  const recent = visibleKnowledge(data).sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,5);
  const queue = model.queue.filter(item=>queueFilter==='all'||item.kind===queueFilter);
  const dossiers=data.clients.slice().sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,4);

  function open(item:Priority) {
    const card = data.cards.find(candidate=>candidate.id===item.cardId);
    if(card) onCard(card);
    else if(item.clientId) navigate('clients',item.clientId,item.kind==='task'?'checklist':item.kind==='handover'?'handover':'summary');
  }
  return <div className="tw-home desk-home page-enter">
    {tab==='home'&&<HomeSearch data={data} navigate={navigate} onCard={onCard} onAsk={onAsk} onSource={onSource}/>}
    {tab==='home'&&<div className="product-home-summary" aria-label="Vue du cabinet"><button onClick={()=>navigate('clients')}><span>Dossiers accessibles</span><strong>{data.clients.length}</strong><small>Votre portefeuille</small></button><button onClick={()=>setTab('operations')}><span>Travail à suivre</span><strong>{model.queue.length}</strong><small>Actions et points ouverts</small></button><button onClick={()=>navigate(writable?'review':'knowledge')}><span>{writable?'Fiches à relire':'Consignes validées'}</span><strong>{writable?model.pending.length+model.invalid.length:model.valid.length}</strong><small>{writable?'Avant la transmission':'Prêtes à consulter'}</small></button></div>}
    <div className="tw-view-tabs" role="group" aria-label="Vues de l’accueil">
      {tabs.map(({id,label,Icon})=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon size={16}/>{label}</button>)}
    </div>
    {tab==='operations' ? <OperationalDashboard {...props} onCalendar={()=>{setTab('calendar');window.scrollTo(0,0)}}/> :
      tab==='insights' ? <WorkspaceInsights data={data} onPlan={id=>navigate('vat',undefined,undefined,id)}/> :
      tab==='calendar' ? <div className="page-enter cabinet-calendar-page">
        <Heading eyebrow="" title="Calendrier des échéances" description="Retrouvez les dates de passation, les échéances TVA et les points à traiter."/>
        <CabinetCalendar entries={calendarEntries(data,model,navigate,open)} expanded/>
      </div> :
      <>
        <div className="desk-home-grid">
          <section className="tw-panel tw-work-queue" aria-labelledby="desk-queue-title">
            <header><span className="desk-icon"><ClipboardList size={17}/></span><h2 id="desk-queue-title">À suivre</h2><span className="tw-counter">{queue.length}</span>
              <select className="home-priority-filter" aria-label="Filtrer les actions" value={queueFilter} onChange={event=>setQueueFilter(event.target.value)}>
                {[['all','Toutes les actions'],...(writable?[['review','Fiches à relire']]:[]),['point','Points ouverts'],['task','Actions de reprise'],['handover','Questions']].map(([id,label])=><option key={id} value={id}>{label}</option>)}
              </select>
            </header>
            <div className="tw-queue-list">
              {queue.slice(0,6).map(item=>{const due=deadlineDay(item.due);return <button type="button" key={item.id} onClick={()=>open(item)}>
                <span className={'tw-queue-mark '+item.kind}>{item.kind==='review'?<ShieldCheck size={16}/>:item.kind==='handover'?<MessageSquare size={16}/>:<FileText size={16}/>}</span>
                <span className="tw-queue-copy">
                  <small className="tw-queue-meta">{priorityLabels[item.kind]}{due&&<time className="tw-queue-deadline" data-overdue={item.overdue||undefined} dateTime={due}>{item.overdue?'En retard · ':''}{formatDeadline(due)}</time>}</small>
                  <strong>{item.title}</strong><span>{item.clientName}{item.owner?' · '+item.owner:''}</span>
                </span>
              </button>})}
              {!queue.length&&<div className="tw-queue-empty"><Check size={20}/><strong>Aucun élément à traiter</strong></div>}
            </div>
            {queue.length>6&&<button className="tw-panel-bottom" type="button" onClick={()=>setTab('operations')}>Voir les {queue.length} éléments à suivre</button>}
          </section>
          <aside className="product-home-context"><Tabs.Root defaultValue="dossiers" className="home-recent-tabs"><Tabs.List aria-label="Éléments récents" className="home-recent-tablist"><Tabs.Trigger value="dossiers">Dossiers récents</Tabs.Trigger><Tabs.Trigger value="consignes">Consignes</Tabs.Trigger></Tabs.List>
          <Tabs.Content value="dossiers" className="product-home-recent"><header><button onClick={()=>navigate('clients')}>Tous les dossiers</button></header>{dossiers.map(client=><button key={client.id} onClick={()=>navigate('clients',client.id)}><span><strong>{client.name}</strong><small>{client.owner||'Responsable à attribuer'}</small></span><time>{dateFr(client.updated)}</time></button>)}{!dossiers.length&&<p>Vos dossiers apparaîtront ici.</p>}</Tabs.Content>
          <Tabs.Content value="consignes" className="product-home-recent"><header><button onClick={()=>navigate('knowledge')}>Bibliothèque</button></header>{recent.map(card=><button key={card.id} onClick={()=>onCard(card)}><span><strong>{card.title}</strong><small>{data.clients.find(c=>c.id===card.client)?.name||'Cabinet'}</small></span><Badge status={card.invalidated?'invalidated':card.status}/></button>)}{!recent.length&&<p>Les consignes apparaîtront ici.</p>}</Tabs.Content></Tabs.Root></aside>
        </div>
        <details className="home-secondary-details"><summary>Échéances et répartition des fiches</summary><div className="home-secondary-content">
        <WorkspaceOverviewCharts data={data} onPlan={id=>navigate('vat',undefined,undefined,id)} onLibrary={()=>navigate('knowledge')} onVat={()=>navigate('vat')}/>
        </div></details>
      </>}
  </div>;
}
