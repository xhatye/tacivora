import {useState} from 'react';
import {Activity,CalendarDays,ChartNoAxesCombined,Check,ClipboardList,FileText,LayoutDashboard,MessageSquare,ShieldCheck} from 'lucide-react';
import HomeSearch from './HomeSearch';
import type {HomeQuestion} from './home-search';
import OperationalDashboard from './OperationalDashboard';
import WorkspaceInsights from './WorkspaceInsights';
import WorkspaceOverviewCharts from './WorkspaceOverviewCharts';
import CabinetCalendar,{calendarEntries} from './CabinetCalendar';
import {dashboardModel,type Priority} from './dashboard-model';
import {Badge,Button,Heading,dateFr} from './ui';
import type {Card,Client,State,View} from './types';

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
  const [queueExpanded,setQueueExpanded] = useState(false);
  const writable = data.user.role!=='reader';
  const model = dashboardModel(data);
  const recent = data.cards.filter(card=>card.status!=='archived').sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,5);
  const queue = model.queue.filter(item=>queueFilter==='all'||item.kind===queueFilter);

  function open(item:Priority) {
    const card = data.cards.find(candidate=>candidate.id===item.cardId);
    if(card) onCard(card);
    else if(item.clientId) navigate('clients',item.clientId,item.kind==='task'?'checklist':item.kind==='handover'?'handover':'summary');
  }
  return <div className="tw-home desk-home page-enter">
    {tab==='home'&&<HomeSearch data={data} navigate={navigate} onCard={onCard} onAsk={onAsk} onSource={onSource}/>}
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
              <select className="home-priority-filter" aria-label="Filtrer les actions" value={queueFilter} onChange={event=>{setQueueFilter(event.target.value);setQueueExpanded(false)}}>
                {[['all','Toutes les actions'],...(writable?[['review','Fiches à relire']]:[]),['point','Points ouverts'],['task','Actions de reprise'],['handover','Questions']].map(([id,label])=><option key={id} value={id}>{label}</option>)}
              </select>
            </header>
            <div className="tw-queue-list" id="desk-queue-list">
              {(queueExpanded?queue:queue.slice(0,4)).map(item=><button type="button" key={item.id} onClick={()=>open(item)}>
                <span className={'tw-queue-mark '+item.kind}>{item.kind==='review'?<ShieldCheck size={16}/>:item.kind==='handover'?<MessageSquare size={16}/>:<FileText size={16}/>}</span>
                <span className="tw-queue-copy">
                  <small>{priorityLabels[item.kind]}{item.overdue?' · date dépassée':''}</small>
                  <strong>{item.title}</strong><span>{item.clientName}{item.owner?' · '+item.owner:''}</span>
                </span>
                {item.due&&<time dateTime={item.due}>{dateFr(item.due)}</time>}
              </button>)}
              {!queue.length&&<div className="tw-queue-empty"><Check size={20}/><strong>Aucun élément à traiter</strong></div>}
            </div>
            {queue.length>4&&<button className="tw-panel-bottom" type="button" aria-controls="desk-queue-list" aria-expanded={queueExpanded} onClick={()=>setQueueExpanded(expanded=>!expanded)}>{queueExpanded?'Afficher moins':`Voir les ${queue.length} actions`}</button>}
          </section>
        </div>
        <details className="home-secondary-details"><summary>Échéances et fiches récentes</summary><div className="home-secondary-content">
        <WorkspaceOverviewCharts data={data} onPlan={id=>navigate('vat',undefined,undefined,id)} onLibrary={()=>navigate('knowledge')} onVat={()=>navigate('vat')}/>
        <div className="desk-home-recent">
          <section className="tw-panel tw-recent">
            <header><span className="desk-icon"><FileText size={17}/></span><h2>Dernières fiches</h2>
              <button type="button" onClick={()=>navigate('knowledge')}>Bibliothèque</button></header>
            {recent.length ? <ul className="desk-recent-list">{recent.map(card=><li key={card.id}><button type="button" onClick={()=>onCard(card)}>
              <span><strong>{card.title}</strong><small>{data.clients.find(item=>item.id===card.client)?.name||'Cabinet'} · {dateFr(card.updated)}</small></span>
              <Badge status={card.invalidated?'invalidated':card.status}/>
            </button></li>)}</ul> : <div className="tw-queue-empty"><FileText size={21}/><strong>Votre première fiche apparaîtra ici.</strong>
              {writable&&data.clients.length===0&&<Button variant="secondary" onClick={onNewClient}>Créer un dossier</Button>}</div>}
          </section>
        </div>
        </div></details>
      </>}
  </div>;
}
