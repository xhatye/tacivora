import {useState} from 'react';
import {BookOpen,Check,ClipboardCheck,FolderOpen,MessageSquare,Plus,ShieldCheck} from 'lucide-react';
import ActivationChecklist from './ActivationChecklist';
import PortfolioHandover from './PortfolioHandover';
import {dashboardModel,type Priority} from './dashboard-model';
import {normalizeSearch} from './workspace-search';
import CabinetCalendar,{calendarEntries} from './CabinetCalendar';
import {Button,Heading,dateFr} from './ui';
import type {State,View,Card,Client} from './types';
import './cabinet-pilotage.css';

type Props={data:State;navigate:(view:View,client?:string,tab?:string,planId?:string)=>void;onCreate:()=>void;onCard:(card:Card)=>void;onInterview:(client:Client)=>void;onCalendar?:()=>void;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<any>};
const labels={review:'Fiche à relire',point:'Point ouvert',task:'Action de reprise',refresh:'Revue échue',handover:'Question de reprise'};
export default function OperationalDashboard({data,navigate,onCreate,onCard,onInterview,onCalendar,mutate}:Props){
 const[filter,setFilter]=useState('all'),[query,setQuery]=useState(''),[limit,setLimit]=useState(6);
 const model=dashboardModel(data),writable=data.user.role!=='reader';
 const manager=data.user.role==='admin'||data.user.role==='manager';
 const search=normalizeSearch(query);
 const queue=model.queue.filter(p=>(filter==='all'||p.kind===filter)&&(!search||normalizeSearch(p.title+' '+p.clientName+' '+p.owner).includes(search)));
 function open(item:Priority){const card=data.cards.find(c=>c.id===item.cardId);if(card)onCard(card);else if(item.clientId)navigate('clients',item.clientId,item.kind==='task'?'checklist':item.kind==='handover'?'handover':'summary')}
 function filterQueue(kind:string){setFilter(kind);setQuery('');setLimit(6)}
 const stats=[
  {label:'Dossiers accessibles',value:data.clients.length,icon:FolderOpen,tone:'blue',action:()=>navigate('clients')},
  {label:writable?'Fiches à relire':'Fiches consultables',value:writable?model.pending.length+model.invalid.length:model.valid.length,
    icon:ShieldCheck,tone:'violet',action:()=>manager?navigate('review'):writable?filterQueue('review'):navigate('knowledge')},
  {label:'Points ouverts',value:model.points.length,icon:MessageSquare,tone:'amber',action:()=>filterQueue('point')},
  {label:'Actions de reprise',value:model.tasks.length,icon:ClipboardCheck,tone:'mint',action:()=>filterQueue('task')},
 ];
 return <div className="page-enter op-dashboard cabinet-pilotage"><Heading eyebrow="" title="Suivi du cabinet" action={manager?<Button onClick={onCreate}><Plus size={16}/>Créer une passation</Button>:undefined}/>
 {!data.demo&&data.campaigns.some(c=>c.teamPending)&&<div className="inline-notice"><p>Complétez les participants des passations avant leur transmission.</p><Button variant="secondary" onClick={()=>navigate('settings')}>Gérer l’équipe</Button></div>}
 <ActivationChecklist data={data} navigate={navigate} onInterview={onInterview} onPrepare={client=>mutate('/clients/'+client.id+'/generate','POST',{engine:client.dataScope==='fictional'&&data.ai?.enabled?'ai':'documentary'},'Première fiche préparée.')}/>
 <section className="cabinet-metrics" aria-label="Indicateurs du cabinet">{stats.map(s=><button key={s.label} type="button" onClick={s.action}>
   <span className="desk-icon" data-tone={s.tone}><s.icon size={19} aria-hidden="true"/></span><strong>{s.value}</strong><span>{s.label}</span>
 </button>)}</section>
 <div className="op-columns"><section className="op-panel op-priorities" aria-labelledby="op-priority-title"><header><div><h2 id="op-priority-title">À traiter</h2></div><span className="op-count" role="status" aria-label="Priorités correspondantes">{queue.length}</span></header><div className="op-filters" aria-label="Filtrer les priorités">{[['all','Tout'],...(writable?[['review','À relire'],['refresh','Revues échues']]:[]),['point','Points ouverts'],['task','Reprise'],['handover','Questions']].map(([id,text])=><button key={id} aria-pressed={filter===id} onClick={()=>{setFilter(id);setLimit(6)}}>{text}</button>)}</div><label className="op-search"><span>Rechercher dans les priorités</span><input type="search" placeholder="Dossier, consigne ou personne…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(6)}}/></label><div className="op-queue">{queue.slice(0,limit).map(item=><button key={item.id} className="op-priority" onClick={()=>open(item)}><span className={'op-priority-icon '+item.kind}>{item.kind==='review'?<ShieldCheck size={18}/>:item.kind==='point'?<MessageSquare size={18}/>:item.kind==='task'?<ClipboardCheck size={18}/>:<BookOpen size={18}/>}</span><span className="op-priority-copy"><small>{labels[item.kind]}{item.overdue&&' · échéance dépassée'}</small><strong>{item.title}</strong><span>{item.clientName} · {item.owner||'À attribuer'}{item.due&&' · '+dateFr(item.due)}</span></span></button>)}{!queue.length&&<div className="op-empty"><Check size={24}/><strong>{search?'Aucun résultat pour cette recherche':'Aucun élément dans cette catégorie'}</strong><p>{search?'Essayez un nom de dossier ou effacez la recherche.':'Les nouvelles fiches, actions et échéances apparaîtront ici.'}</p></div>}</div>{queue.length>limit&&<div className="op-load-more"><Button variant="secondary" onClick={()=>setLimit(v=>v+6)}>Afficher les éléments suivants ({queue.length-limit})</Button></div>}</section>
 <aside className="op-summary"><section className="op-panel"><header><div><h2>État des fiches</h2><p>Répartition actuelle dans votre périmètre</p></div></header><div className="op-chart-total"><strong>{model.totalCards}</strong><span>fiche{model.totalCards===1?'':'s'} de savoir</span></div><div className="op-stacked" role="img" aria-label={`${model.valid.length} fiches validées, ${model.pending.length} à relire, ${model.invalid.length} à vérifier après modification d’une source.`}>{[{id:'valid',n:model.valid.length},{id:'pending',n:model.pending.length},{id:'invalid',n:model.invalid.length}].map(s=>s.n>0&&<span key={s.id} className={s.id} style={{width:(s.n/model.totalCards*100)+'%'}}/>)}</div><dl className="op-legend">{[['valid','Validées',model.valid.length],['pending','À relire',model.pending.length],['invalid','Source à vérifier',model.invalid.length]].map(([id,label,n])=><div key={id}><dt><i className={String(id)}/>{label}</dt><dd>{n}</dd></div>)}</dl>{!model.totalCards&&<p className="op-footnote">Ajoutez une explication à un dossier pour préparer les premières fiches.</p>}</section>
 <CabinetCalendar entries={calendarEntries(data,model,navigate,open)} onExpand={onCalendar}/></aside></div>

 <PortfolioHandover onVat={()=>navigate('campaigns',undefined,'vat')} data={data} onOpen={(id,tab)=>navigate('clients',id,tab)}/>
 </div>
}
