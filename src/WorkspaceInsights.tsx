import {ArrowUpRight,CalendarDays,ClipboardList,FileText} from 'lucide-react';
import type {State} from './types';
import {dateFr} from './ui';
import {workspaceInsights} from './workspace-insights';
import {dashboardModel} from './dashboard-model';
import './cabinet-pilotage.css';

type Bar={label:string;count:number;tone:string};

function Chart({title,bars,empty,kind}:{title:string;bars:Bar[];empty:string;kind:'cards'|'vat'}){
  const total=bars.reduce((sum,bar)=>sum+bar.count,0);
  const Icon=kind==='cards'?FileText:CalendarDays;
  return <section className="tw-insight-panel">
    <header>
      <span className="tw-insight-icon"><Icon size={16}/></span>
      <h2>{title}</h2>
      <strong aria-label={`${total} au total`}>{total}</strong>
    </header>
    {total>0?<>{kind==='cards'&&<CardDonut bars={bars} total={total}/>}<dl className="tw-insight-bars">
      {bars.map(bar=><div key={bar.label}>
        <dt>{bar.label}</dt>
        <dd>
          <strong>{bar.count}</strong>
          <span className="tw-insight-track" aria-hidden="true">
            <span data-tone={bar.tone} style={{width:`${100*bar.count/total}%`}}/>
          </span>
        </dd>
      </div>)}
    </dl></>:<p className="tw-insight-empty">{empty}</p>}
  </section>;
}

function CardDonut({bars,total}:{bars:Bar[];total:number}){
  const tones=['var(--status-valid)','var(--status-review)','var(--status-invalid)'];
  let start=0;
  const slices=bars.flatMap(({count},index)=>{
    if(!count)return [];
    const end=start+count/total*100;
    const segment=`${tones[index]} ${start}% ${end}%`;
    start=end;
    return [segment];
  });
  const background=slices.length===1?tones[bars.findIndex(bar=>bar.count>0)]:`conic-gradient(${slices.join(', ')})`;
  return <div className="insight-donut" aria-hidden="true" style={{background}}>
    <strong>{total}</strong>
  </div>;
}

function VatTimeline({dates}:{dates:string[]}){
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date());
  const start=Date.parse(today+'T00:00:00Z');
  const week=7*24*60*60*1000;
  const points=Array.from({length:6},(_,index)=>{
    const from=start+index*week;
    const label=dateFr(new Date(from).toISOString().slice(0,10));
    return {label,count:dates.filter(date=>{
      const time=Date.parse(date.slice(0,10)+'T00:00:00Z');
      return time>=from&&time<from+week;
    }).length};
  });
  const max=Math.max(1,...points.map(point=>point.count));
  return <section className="tw-insight-panel">
    <header><span className="tw-insight-icon"><CalendarDays size={16}/></span><h2>Échéances TVA à venir</h2></header>
    <div className="insight-date-bars" role="list" aria-label="Six semaines à partir d’aujourd’hui">
      {points.map(({label,count})=><div role="listitem" key={label} aria-label={`À partir du ${label}, ${count} échéance${count===1?'':'s'}`}>
        <strong>{count}</strong><i aria-hidden="true" style={{height:`${count/max*100}%`}}/><span>{label}</span>
      </div>)}
    </div>
    <p className="insight-chart-caption">Priorités datées, par période de sept jours.</p>
  </section>;
}

export default function WorkspaceInsights({data,onPlan}:{data:State;onPlan:(id:string)=>void}){
  const {cards,vat,rows}=workspaceInsights(data);
  const workload=dashboardModel(data).dossiers.map(({client,pending,points,tasks})=>({label:client.name,count:pending+points+tasks,tone:'blue'}))
    .filter(item=>item.count>0).sort((a,b)=>b.count-a.count).slice(0,6);
  return <div className="tw-insights">
    <header className="tw-insights-heading">
      <div>
        <h1>Indicateurs</h1>
        <p>État des fiches et priorités de TVA sur les dossiers auxquels vous avez accès.</p>
      </div>
    </header>
    <div className="tw-insight-grid">
      <Chart title="État des fiches" bars={cards} kind="cards" empty="Il n’y a encore aucune fiche dans cette vue."/>
      <Chart title="Reprises de TVA à suivre" bars={vat} kind="vat" empty="Aucune reprise de TVA ne demande d’action dans les passations actives."/>
      <VatTimeline dates={rows.flatMap(row=>row.deadline?[row.deadline]:[])}/>
      <section className="tw-insight-panel">
        <header><span className="tw-insight-icon"><ClipboardList size={16}/></span><h2>Actions ouvertes par dossier</h2></header>
        {workload.length>0?<><dl className="tw-insight-bars">{workload.map(item=><div key={item.label}>
          <dt>{item.label}</dt><dd><strong>{item.count}</strong>
          <span className="tw-insight-track" aria-hidden="true"><span data-tone={item.tone} style={{width:`${100*item.count/workload[0].count}%`}}/></span></dd>
        </div>)}</dl><p className="insight-chart-caption">Fiches à relire, points ouverts et étapes de reprise, pour les six dossiers les plus chargés au maximum.</p></>
        :<p className="tw-insight-empty">Aucune action ouverte dans les dossiers accessibles.</p>}
      </section>
    </div>
    <section className="tw-insight-panel tw-insight-table">
      <header><span className="tw-insight-icon"><CalendarDays size={16}/></span><h2>Priorités TVA par passation</h2></header>
      {rows.length>0?<div className="tw-insight-table-scroll" tabIndex={0} role="region" aria-label="Tableau des reprises de TVA">
        <table role="table" aria-label="Reprises de TVA triées par priorité">
          <thead role="rowgroup"><tr role="row"><th scope="col">Dossier et passation</th><th scope="col">Motif</th><th scope="col">Échéance</th><th scope="col">Responsable</th></tr></thead>
          <tbody role="rowgroup">{rows.map(row=><tr role="row" key={row.id}>
            <th scope="row"><button type="button" onClick={()=>onPlan(row.id)} aria-label={`Ouvrir la reprise TVA de ${row.client.name} dans ${row.campaign}`}>{row.client.name}<ArrowUpRight size={14}/></button><small>{row.campaign}</small></th>
            <td><span className="tw-insight-status" data-rank={row.status.rank}>{row.status.label}</span></td>
            <td><span className="tw-insight-mobile-label" aria-hidden="true">Échéance</span>{row.deadline?<time dateTime={row.deadline}>{dateFr(row.deadline)}</time>:'À définir'}</td>
            <td><span className="tw-insight-mobile-label" aria-hidden="true">Responsable</span>{row.owner}</td>
          </tr>)}</tbody>
        </table>
      </div>:<p className="tw-insight-empty">Les reprises avec une échéance proche, des pièces manquantes ou un contrôle à compléter apparaîtront ici.</p>}
    </section>
  </div>;
}

