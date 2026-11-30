import {useState} from 'react';
import {ArrowRight, CalendarDays, FileCheck2} from 'lucide-react';
import {dateFr} from './ui';
import {workspaceInsights} from './workspace-insights';
import {parisToday} from './vat-portfolio';
import type {State} from './types';

const weekday = new Intl.DateTimeFormat('fr-FR', {weekday:'short', timeZone:'UTC'});
const fullDate = new Intl.DateTimeFormat('fr-FR', {weekday:'long', day:'numeric', month:'long', timeZone:'UTC'});
const tones: Record<string,string> = {blue:'var(--desk-blue)',violet:'var(--desk-violet)',warning:'var(--desk-amber)'};

export default function WorkspaceOverviewCharts({data,onPlan,onLibrary,onVat}: {
  data:State; onPlan:(id:string)=>void; onLibrary:()=>void; onVat:()=>void;
}) {
  const today = parisToday();
  const {cards,rows} = workspaceInsights(data);
  const days = Array.from({length:7}, (_, index) => {
    const value = new Date(today);
    value.setUTCDate(value.getUTCDate()+index);
    const iso = value.toISOString().slice(0,10);
    return {iso, date:value, entries:rows.filter(row=>row.deadline===iso)};
  });
  const busiest = Math.max(1,...days.map(day=>day.entries.length));
  const totalDates = days.reduce((sum,day)=>sum+day.entries.length,0);
  const totalCards = cards.reduce((sum,bar)=>sum+bar.count,0);
  const [selected,setSelected] = useState('');
  const current = days.find(day=>day.iso===selected) || days.find(day=>day.entries.length) || days[0];
  return <aside className="desk-overview-charts" aria-label="Échéances et fiches">
    <section className="desk-chart">
      <header><span className="desk-icon"><CalendarDays size={16}/></span><div><h2>Échéances TVA</h2><p>7 jours, à partir d’aujourd’hui</p></div>
        <button type="button" className="desk-chart-link" aria-label="Ouvrir Reprise TVA" onClick={onVat}><ArrowRight size={17}/></button></header>
      {totalDates>0 ? <>
        <div className="desk-deadline-bars" role="group" aria-label="Échéances par jour">
          {days.map(day=><button type="button" key={day.iso} aria-pressed={day.iso===current.iso} onClick={()=>setSelected(day.iso)}
            aria-label={fullDate.format(day.date)+', '+day.entries.length+' échéance'+(day.entries.length===1?'':'s')}>
            <span>{day.entries.length}</span>
            <i aria-hidden="true" style={{height:day.entries.length?Math.round(9+day.entries.length/busiest*50):3}}/>
            <small>{weekday.format(day.date).replace('.','')}</small>
          </button>)}
        </div>
        <div className="desk-deadline-details">
          <strong>{fullDate.format(current.date)}</strong>
          {current.entries.length ? <ul>{current.entries.slice(0,3).map(item=><li key={item.id}><button type="button" onClick={()=>onPlan(item.id)}>
            <span>{item.client.name}<small>{item.campaign}</small></span><ArrowRight size={14}/>
          </button></li>)}</ul> : <p>Aucune échéance à cette date.</p>}
          {current.entries.length>3&&<button className="desk-inline" type="button" onClick={onVat}>Ouvrir le portefeuille TVA <ArrowRight size={13}/></button>}
        </div>
      </> : <p className="desk-chart-empty">Aucune échéance TVA ouverte sur cette période.</p>}
    </section>
    <section className="desk-chart">
      <header><span className="desk-icon"><FileCheck2 size={16}/></span><div><h2>État des fiches</h2><p>{totalCards} fiche{totalCards===1?'':'s'} dans votre périmètre</p></div>
        <button type="button" className="desk-chart-link" aria-label="Ouvrir la bibliothèque de fiches" onClick={onLibrary}><ArrowRight size={17}/></button></header>
      {totalCards ? <>
        <div className="desk-sheet-chart" aria-hidden="true">{cards.filter(item=>item.count>0).map(item=><i key={item.label}
          style={{flexBasis:(100*item.count/totalCards)+'%',background:tones[item.tone]}}/>)}</div>
        <dl className="desk-sheet-legend">{cards.map(item=><div key={item.label}><dt><i aria-hidden="true" style={{background:tones[item.tone]}}/>{item.label}</dt><dd>{item.count}</dd></div>)}</dl>
      </> : <p className="desk-chart-empty">Les premières fiches apparaîtront ici.</p>}
    </section>
  </aside>;
}
