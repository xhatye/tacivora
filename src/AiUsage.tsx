import {useEffect,useId,useState,type CSSProperties,type KeyboardEvent} from 'react';
import {Gauge,RefreshCw} from 'lucide-react';
import {api} from './api';
import {hostedApiRequest} from './hosted-api';
import {Button} from './ui';
import type {State} from './types';
import type {AiWindow} from './ai-usage-client';
import './ai-usage.css';

type Quota={kind:'cabinet'|'general'|'dossier'|'voice'|'shared';limit:number;used:number|null;remaining:number|null;saturated:boolean;resetAt:string|null};
type Usage={quotas:Quota[];windows?:AiWindow[];daily?:{day:string;used:number}[]};
type ChartPoint={key:string;label:string;shortLabel:string;used:number;tone:string};
const labels={cabinet:'Demandes du cabinet',general:'Assistant public et brouillons TVA',dossier:'Chat et documents de la démo',voice:'Dictée de la démo',shared:'Plafond mensuel commun'};
const demoSeries=[
  {key:'dossier',shortLabel:'Chat',tone:'blue'},
  {key:'general',shortLabel:'Assistant et TVA',tone:'purple'},
  {key:'voice',shortLabel:'Dictée',tone:'green'},
] as const;
const dayLabel=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'});
const fullDayLabel=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'});

function UsageChart({demo,usage}:{demo:boolean;usage:Usage}){
  const title=useId();
  const [windowSize,setWindowSize]=useState(7);
  const [selected,setSelected]=useState<string>();
  const points:ChartPoint[]=demo?demoSeries.flatMap(({key,shortLabel,tone})=>{
    const used=usage.quotas.find(quota=>quota.kind===key)?.used;
    return used==null?[]:[{key,shortLabel,tone,label:labels[key],used}];
  }):(usage.daily??[]).slice(-windowSize).map(({day,used})=>{
    const date=new Date(day);
    return {key:day,label:fullDayLabel.format(date),shortLabel:dayLabel.format(date),used,tone:'blue'};
  });
  if(!points.length)return null;
  const index=Math.max(0,points.findIndex(point=>point.key===(selected??points.at(-1)?.key)));
  const active=points[index];
  const limit=Math.max(...usage.quotas.filter(quota=>quota.used!==null).map(quota=>quota.limit),...points.map(point=>point.used),1);
  const total=points.reduce((sum,point)=>sum+point.used,0);
  const range=demo?'Quotas en cours · 24 h':`${points[0].shortLabel} – ${points.at(-1)?.shortLabel} · UTC`;

  function navigate(event:KeyboardEvent<HTMLButtonElement>,position:number){
    const moves:Record<string,number|undefined>={ArrowLeft:position-1,ArrowRight:position+1,Home:0,End:points.length-1};
    const next=moves[event.key];
    if(next===undefined)return;
    event.preventDefault();
    const buttons=event.currentTarget.parentElement?.querySelectorAll('button');
    buttons?.[Math.min(points.length-1,Math.max(0,next))]?.focus();
  }

  return <section className="ai-usage-chart" aria-labelledby={title}>
    <div className="ai-usage-chart-header">
      <div><h3 id={title}>{demo?'Consommation par outil':'Historique de consommation'}</h3><p>{range}</p></div>
      {!demo&&<div className="ai-usage-period" role="group" aria-label="Période du graphique">
        {[7,30].map(days=><button key={days} type="button" aria-pressed={windowSize===days}
          onClick={()=>{setWindowSize(days);setSelected(undefined);}}>{days} jours</button>)}
      </div>}
    </div>
    <p className="ai-usage-chart-total"><strong>{total}</strong> demande{total===1?'':'s'} consommée{total===1?'':'s'}</p>
    <div className="ai-usage-chart-body" style={{'--points':points.length} as CSSProperties}>
      <div className="ai-usage-chart-scale" aria-hidden="true"><span>{limit}</span><span>{limit/2}</span><span>0</span></div>
      <div className="ai-usage-bars" role="group" aria-label={demo?'Demandes par outil':'Demandes quotidiennes'}>
        {points.map((point,position)=><button type="button" key={point.key} data-tone={point.tone}
          className="ai-usage-bar" style={{'--value':`${100*point.used/limit}%`} as CSSProperties}
          aria-label={`${point.label} · ${point.used} ${point.used===1?'demande':'demandes'}`}
          aria-pressed={position===index} tabIndex={position===index?0:-1}
          onFocus={()=>setSelected(point.key)} onClick={()=>setSelected(point.key)} onKeyDown={event=>navigate(event,position)}>
          <span aria-hidden="true"/>
        </button>)}
      </div>
      <div className="ai-usage-chart-axis" aria-hidden="true">
        {points.map((point,position)=><span key={point.key} style={{gridColumn:position+1}} data-tone={demo?point.tone:undefined}
          data-tick={position===0||position===points.length-1||position===Math.floor((points.length-1)/2)?'primary':undefined}>
          {(demo||points.length<=7||position%7===0&&points.length-position>=5||position===points.length-1)&&point.shortLabel}
        </span>)}
      </div>
    </div>
    <div className="ai-usage-chart-footer">
      {!demo&&<span><i aria-hidden="true"/> Demandes quotidiennes</span>}
      <output>{active.label} <strong>{active.used} / {limit}</strong></output>
    </div>
  </section>;
}

export default function AiUsage({data}:{data:State}){
  const [usage,setUsage]=useState<Usage|null>(null);
  const [error,setError]=useState('');
  const [reload,setReload]=useState(0);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    setLoading(true);
    setError('');
    async function read(){
      if(!data.demo)return api<Usage>('/ai/usage');
      const {url,...transport}=hostedApiRequest('/public/ai-usage');
      const response=await fetch(url,{...transport,signal:controller.signal,cache:'no-store'});
      if(!response.ok)throw new Error('Quota indisponible');
      return response.json() as Promise<Usage>;
    }
    read().then(result=>{
      if(!Array.isArray(result.quotas))throw new Error('Quota indisponible');
      if(active)setUsage(result);
    }).catch(()=>{
      if(active)setError('La consommation n’a pas pu être chargée. Réessayez dans quelques instants.');
    }).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;controller.abort();};
  },[data.demo,reload]);
  const quotas=usage?.quotas;
  const date=new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'});
  const fallback=data.demo?'10 demandes par catégorie et par connexion sur 24 heures. Plafond commun de 240 demandes par mois.':
    data.ai?`${data.ai.dailyLimit} demandes par jour pour ce cabinet. Plafond commun de ${data.ai.monthlyGlobalLimit} demandes par mois.`:'';
  return <section className="panel ai-usage">
    <header><div><h2><Gauge size={20}/> Usage de l’IA</h2><p>{data.demo?'Demandes de votre connexion et plafond commun de la démo.':'Demandes consommées par votre cabinet et plafond commun des essais.'}</p></div>
      <Button variant="secondary" disabled={loading} onClick={()=>setReload(value=>value+1)}><RefreshCw size={15}/>Actualiser</Button>
    </header>
    {loading&&!quotas&&<p role="status">Lecture des compteurs…</p>}
    {error&&<p role="alert">{error}</p>}
    {!quotas&&error&&fallback&&<p>{fallback}</p>}
    {!!usage?.windows?.length&&<div className="ai-usage-grid">{usage.windows.map(window=><article key={window.kind}>
      <h3>{window.kind==='daily'?'Limite quotidienne':'Limite hebdomadaire'}</h3>
      <strong>{window.remaining} <small>/ {window.limit} demandes restantes</small></strong>
      <progress max={window.limit} value={window.remaining} aria-label={window.kind==='daily'?'Demandes quotidiennes restantes':'Demandes hebdomadaires restantes'}/>
      <small>Réinitialisation : {date.format(new Date(window.resetAt))}</small>
    </article>)}</div>}
    {usage&&<UsageChart demo={data.demo} usage={usage}/>}
    {quotas&&<div className="ai-usage-grid">
      {quotas.map(quota=><article key={quota.kind}>
        <h3>{labels[quota.kind]}</h3>
        {quota.used===null?<><strong>{quota.limit} demandes</strong><p>{quota.saturated?'Plafond atteint':'Plafond disponible'} · partagé entre les essais</p></>:
          <><strong>{quota.used} <small>/ {quota.limit} demandes</small></strong>
            <progress aria-label={labels[quota.kind]} max={quota.limit} value={quota.used}/>
            <p>{quota.remaining} demande{quota.remaining===1?' restante':'s restantes'}</p></>}
        <small>{quota.resetAt?'Renouvellement le '+date.format(new Date(quota.resetAt)):'Période de 24 h à partir de la première demande.'}</small>
      </article>)}
    </div>}
    <p className="muted">Une demande réservée consomme une unité, y compris si le modèle ne répond pas.</p>
  </section>;
}
