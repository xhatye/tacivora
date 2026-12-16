import {useEffect,useId,useRef,useState} from 'react';
import {readAiWindows,type AiWindowUsage} from './ai-usage-client';
import './ai-usage-meter.css';

export default function AiUsageMeter({demo,cabinet,refreshKey,onManage}:{demo:boolean;cabinet:string;refreshKey:string;onManage:()=>void}){
 const id=useId(),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false),[usage,setUsage]=useState<AiWindowUsage|null>(null),[error,setError]=useState(false),[refresh,setRefresh]=useState(0),[loading,setLoading]=useState(false);
 const [position,setPosition]=useState({left:12,top:12});
 useEffect(()=>{
  const node=panel.current;if(!node)return;
  const toggle=()=>setOpen(node.matches(':popover-open'));
  node.addEventListener('toggle',toggle);return()=>node.removeEventListener('toggle',toggle);
 },[]);
 useEffect(()=>{
  const controller=new AbortController();let active=true;setLoading(true);setError(false);
  readAiWindows(demo,controller.signal).then(value=>{if(active)setUsage(value)}).catch(()=>{if(active)setError(true)}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false;controller.abort()};
 },[demo,refreshKey,refresh]);
 useEffect(()=>{if(open)setRefresh(value=>value+1)},[open]);
 useEffect(()=>{
  const update=()=>setRefresh(value=>value+1);
  const visible=()=>{if(!document.hidden)update()};
  window.addEventListener('tacivora:ai-usage-change',update);document.addEventListener('visibilitychange',visible);
  const timer=open?window.setInterval(update,60000):undefined;
  return()=>{window.removeEventListener('tacivora:ai-usage-change',update);document.removeEventListener('visibilitychange',visible);window.clearInterval(timer)};
 },[open]);
 useEffect(()=>{
  if(!open)return;
  const place=()=>{
   const anchor=trigger.current?.getBoundingClientRect(),box=panel.current?.getBoundingClientRect();if(!anchor||!box)return;
   const top=anchor.top>=box.height+20?anchor.top-box.height-8:anchor.bottom+8;
   setPosition({left:Math.max(12,Math.min(anchor.left,innerWidth-box.width-12)),top:Math.max(12,Math.min(top,innerHeight-box.height-12))});
  };
  place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true)};
 },[open,usage,error,loading]);
 const windows=usage?.windows.filter(item=>item.kind==='daily'||item.kind==='weekly').sort((a,b)=>a.kind==='daily'?-1:b.kind==='daily'?1:0);
 const extraBlock=usage?.blockedBy?.find(item=>item.kind==='shared'||item.kind==='daily');
 const ratio=usage?.blockedBy?.length?0:windows?.length?Math.min(...windows.map(item=>Math.max(0,Math.min(1,item.remaining/item.limit)))):null;
 const date=new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 return <div className="chat-usage-meter">
  <button ref={trigger} type="button" className="chat-usage-trigger" popoverTarget={id} aria-haspopup="dialog" aria-expanded={open}
   aria-label="Utilisation de l’IA" title="Utilisation de l’IA" data-low={ratio!==null&&ratio<=.2||undefined}>
   <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><circle className="usage-ring-track" cx="16" cy="16" r="12"/>
    {ratio!==null&&<circle className="usage-ring-value" cx="16" cy="16" r="12" strokeDasharray={75.4} strokeDashoffset={75.4*(1-ratio)} transform="rotate(-90 16 16)"/>}
    <path d="m16 10 6 6-6 6-6-6Z" fill="currentColor" opacity=".7"/>
   </svg>
  </button>
  <div id={id} ref={panel} popover="auto" className="chat-usage-popover" role="dialog" aria-label="Utilisation de l’IA" style={position}>
   <header><strong>Utilisation de l’IA</strong><span>{demo?'Démo · chat':cabinet}</span></header>
   {extraBlock&&!error&&<p role="status">{extraBlock.message} Réinitialisation : {date.format(new Date(extraBlock.resetAt))}.</p>}
   {loading&&!usage&&<p role="status">Lecture des compteurs…</p>}
   {error?<div className="chat-usage-error"><p role="status">Compteurs indisponibles</p><button type="button" onClick={()=>setRefresh(value=>value+1)}>Réessayer</button></div>:
    windows?.map(item=><section key={item.kind} className="chat-usage-window">
     <div><span>{item.kind==='daily'?'Limite quotidienne':'Limite hebdomadaire'}</span><strong>{Math.round(100*Math.max(0,Math.min(item.limit,item.remaining))/item.limit)} % restants</strong></div>
     <progress max={item.limit} value={Math.max(0,item.remaining)} aria-label={item.kind==='daily'?'Demandes quotidiennes restantes':'Demandes hebdomadaires restantes'}/>
     <small>{item.used} / {item.limit} demandes utilisées</small><small>Réinitialisation : {date.format(new Date(item.resetAt))}</small>
    </section>)}
   <button type="button" className="chat-usage-manage" onClick={()=>{panel.current?.hidePopover();onManage()}}>Gérer l’utilisation</button>
  </div>
 </div>;
}
