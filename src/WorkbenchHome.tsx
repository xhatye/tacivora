import {useState} from 'react';
import {Activity,CalendarDays,ChartNoAxesCombined,LayoutDashboard} from 'lucide-react';
import type {HomeQuestion} from './home-search';
import OperationalDashboard from './OperationalDashboard';
import WorkspaceInsights from './WorkspaceInsights';
import WorkspaceOverviewCharts from './WorkspaceOverviewCharts';
import CabinetCalendar,{calendarEntries} from './CabinetCalendar';
import {dashboardModel,type Priority} from './dashboard-model';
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
const tabs = [
  {id:'operations', label:'Suivi du cabinet', Icon:Activity},
  {id:'home', label:'Récents', Icon:LayoutDashboard},
  {id:'insights', label:'Indicateurs', Icon:ChartNoAxesCombined},
  {id:'calendar', label:'Calendrier', Icon:CalendarDays},
] as const;

export default function WorkbenchHome(props:Props) {
  const {data,navigate,onCard} = props;
  const [tab,setTab] = useState<typeof tabs[number]['id']>(()=>tabs.find(item=>item.id===props.initialTab)?.id??'operations');
  const model = tab==='calendar'?dashboardModel(data):null;
  const recent = tab!=='home'?[]:visibleKnowledge(data).sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,5);
  const dossiers=tab!=='home'?[]:data.clients.slice().sort((a,b)=>b.updated.localeCompare(a.updated)).slice(0,4);

  function open(item:Priority) {
    const card = data.cards.find(candidate=>candidate.id===item.cardId);
    if(card) onCard(card);
    else if(item.clientId) navigate('clients',item.clientId,item.kind==='task'?'checklist':item.kind==='handover'?'handover':'summary');
  }
  return <div className="tw-home desk-home page-enter">
    <div className="tw-view-tabs" role="group" aria-label="Vues de l’accueil">
      {tabs.map(({id,label,Icon})=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon size={16}/>{label}</button>)}
    </div>
    {tab==='operations' ? <OperationalDashboard {...props} onCalendar={()=>{setTab('calendar');window.scrollTo(0,0)}}/> :
      tab==='insights' ? <WorkspaceInsights data={data} onPlan={id=>navigate('vat',undefined,undefined,id)}/> :
      tab==='calendar' && model ? <div className="page-enter cabinet-calendar-page">
        <Heading eyebrow="" title="Calendrier des échéances" description="Retrouvez les dates de passation, les échéances TVA et les points à traiter."/>
        <CabinetCalendar entries={calendarEntries(data,model,navigate,open)} expanded/>
      </div> :
      <>
        <div className="ops-recents">
          <section><header><h2>Dossiers récents</h2><button onClick={()=>navigate('clients')}>Tous les dossiers</button></header>
            {dossiers.map(client=><button key={client.id} onClick={()=>navigate('clients',client.id)}><span><strong>{client.name}</strong><small>{client.owner||'Responsable à attribuer'}</small></span><time>{dateFr(client.updated)}</time></button>)}
            {!dossiers.length&&<p>Vos dossiers apparaîtront ici.</p>}
          </section>
          <section><header><h2>Consignes récentes</h2><button onClick={()=>navigate('knowledge')}>Bibliothèque</button></header>
            {recent.map(card=><button key={card.id} onClick={()=>onCard(card)}><span><strong>{card.title}</strong><small>{data.clients.find(c=>c.id===card.client)?.name||'Cabinet'}</small></span><Badge status={card.invalidated?'invalidated':card.status}/></button>)}
            {!recent.length&&<p>Les consignes apparaîtront ici.</p>}
          </section>
        </div>
        <details className="home-secondary-details"><summary>Échéances et répartition des fiches</summary><div className="home-secondary-content">
        <WorkspaceOverviewCharts data={data} onPlan={id=>navigate('vat',undefined,undefined,id)} onLibrary={()=>navigate('knowledge')} onVat={()=>navigate('vat')}/>
        </div></details>
      </>}
  </div>;
}
