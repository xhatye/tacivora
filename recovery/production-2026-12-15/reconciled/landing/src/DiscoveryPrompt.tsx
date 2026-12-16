import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,Check,ChevronDown,X} from 'lucide-react';
import './discovery-campaign.css';

const scenarios=[
 {id:'depart',label:'Départ d’un collaborateur'},
 {id:'absence',label:'Absence prévue'},
 {id:'arrivee',label:'Reprise de dossiers'},
];

export default function DiscoveryPrompt({open,setOpen}:{open:boolean;setOpen:(value:boolean)=>void}){
 const ref=useRef<HTMLDialogElement>(null),offered=useRef(false);
 const title=useRef<HTMLHeadingElement>(null);
 const[closing,setClosing]=useState(false);
 const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(closeTimer.current)clearTimeout(closeTimer.current)},[]);
 useEffect(()=>{if(open)setClosing(false)},[open]);
 function dismiss(){
  if(closing)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){setOpen(false);return}
  setClosing(true);
  closeTimer.current=setTimeout(()=>{setOpen(false);closeTimer.current=null},280);
 }
 useEffect(()=>{if(location.hash||matchMedia('(prefers-reduced-motion: reduce)').matches)return;let ready=false;const offer=()=>{if(!ready||offered.current||document.hidden||scrollY<innerHeight*.6||document.querySelector('dialog[open],.tg-panel')||document.activeElement?.matches('input,textarea,select'))return;offered.current=true;setOpen(true)};const timer=setTimeout(()=>{ready=true;offer()},30000);window.addEventListener('scroll',offer,{passive:true});return()=>{clearTimeout(timer);window.removeEventListener('scroll',offer)}},[setOpen]);
 useEffect(()=>{
  if(!open)return;
  offered.current=true;
  const panel=ref.current;
  if(!panel)return;
  const previous=document.activeElement as HTMLElement|null;
  const overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  panel.showModal();
  title.current?.focus({preventScroll:true});
  return ()=>{
   panel.close();
   document.body.style.overflow=overflow;
   if(previous?.isConnected)previous.focus({preventScroll:true});
  };
 },[open]);
 if(typeof document==='undefined')return null;
 return createPortal(
  <dialog className={'dp-dialog dp-campaign'+(closing?' is-closing':'')} ref={ref}
   aria-labelledby="dp-title" aria-describedby="dp-description"
   onClick={event=>{if(event.target instanceof Element&&!event.target.closest('a,button,label,select'))dismiss()}}
   onCancel={event=>{event.preventDefault();dismiss()}}>
   {open&&<picture className="dp-art">
    <source media="(max-width: 800px) and (orientation: portrait), (max-width: 640px)" srcSet="/brand/discovery-archive-mobile.webp"/>
    <img src="/brand/discovery-archive.webp" alt="" width="1536" height="1024" decoding="async"/>
   </picture>}
   <button type="button" className="dp-close" aria-label="Fermer la présentation" onClick={dismiss}><X size={20}/></button>
   <div className="dp-copy">
    <div className="dp-content">
     <span className="dp-label"><img src="/brand/tacivora-symbol.svg" alt="" width="25" height="25"/>Démo interactive</span>
     <h2 id="dp-title" ref={title} tabIndex={-1}>Testez une passation<br/>de dossier client.</h2>
     <p id="dp-description">Choisissez une situation et suivez le dossier jusqu’à sa reprise par un collègue.</p>
     <form className="dp-form" action="/decouvrir" method="get">
      <label className="dp-select">
       <select name="cas" aria-label="Situation à explorer" defaultValue="depart">
        {scenarios.map(({id,label})=><option key={id} value={id}>{label}</option>)}
       </select>
       <ChevronDown size={17} aria-hidden="true"/>
      </label>
      <button className="dp-primary" type="submit">Ouvrir l’exemple <ArrowRight size={16}/></button>
     </form>
     <button type="button" className="dp-skip" onClick={dismiss}>Continuer sur le site</button>
    </div>
    <p className="dp-foot"><Check size={15}/> Sans compte · Dossier fictif</p>
   </div>
  </dialog>,document.body)
}
