import {useEffect,useId,useRef,useState} from 'react';
import {Check,ChevronDown,Settings2} from 'lucide-react';
import type {State,View} from './types';
import {gemmaModel} from '../shared/workers-ai-models.mjs';
import AiUsageMeter from './AiUsageMeter';
import './rollback-model-selector.css';

function ModelIcon(){
 return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
  <rect x="2" y="3" width="16" height="14" rx="3" stroke="currentColor" strokeWidth="1.7"/>
  <path d="M8 6.5v7M12 6.5v7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
 </svg>;
}

export default function RollbackModelSelector({data,navigate,disabled=false}:{
 data:State;navigate:(view:View,client?:string,tab?:string)=>void;disabled?:boolean;
}){
 const id=useId(),anchor=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false),[openedOnce,setOpenedOnce]=useState(false);
 const [position,setPosition]=useState({left:8,top:8});
 const label=(data.ai?.models?.find(model=>model.id===data.ai?.model)||gemmaModel).label.replace(' de Google','');
 useEffect(()=>{
  const menu=panel.current;
  if(!menu)return;
  const toggle=()=>{
   const shown=menu.matches(':popover-open');
   if(shown)setOpenedOnce(true);
   setOpen(shown);
  };
  menu.addEventListener('toggle',toggle);
  return ()=>menu.removeEventListener('toggle',toggle);
 },[]);
 useEffect(()=>{
  if(!open)return;
  const place=()=>{
   const rect=anchor.current?.getBoundingClientRect(),menu=panel.current;
   if(!rect||!menu)return;
   const {offsetWidth:width,offsetHeight:height}=menu;
   setPosition({
    left:Math.max(8,Math.min(rect.right-width,innerWidth-width-8)),
    top:Math.max(8,Math.min(rect.top>=height+16?rect.top-height-8:rect.bottom+8,innerHeight-height-8)),
   });
  };
  place();
  window.addEventListener('resize',place);
  window.addEventListener('scroll',place,true);
  panel.current?.querySelector<HTMLButtonElement>('[role=menuitemradio]')?.focus();
  return ()=>{
   window.removeEventListener('resize',place);
   window.removeEventListener('scroll',place,true);
  };
 },[open]);
 const close=()=>{panel.current?.hidePopover();anchor.current?.focus()};
 return <>
  <button ref={anchor} type="button" className="rollback-model-trigger" aria-label="Modèle de l’IA" aria-haspopup="menu" aria-expanded={open} popoverTarget={id} disabled={disabled}>
   <ModelIcon/><span>Standard</span><ChevronDown size={15}/>
  </button>
  <div ref={panel} id={id} popover="auto" role="menu" aria-label="Modèle de l’IA" className="rollback-model-menu" style={position} onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();close()}
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    const rows=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('.rollback-model-row')??[]);
    const current=rows.indexOf(event.target as HTMLButtonElement);
    rows[(current+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length]?.focus();
   }
  }}>
   <div className="rollback-model-heading">Modèle</div>
   <button type="button" className="rollback-model-row rollback-model-tier" role="menuitemradio" aria-checked="true" onClick={close}>
    <ModelIcon/><span>Standard</span><span className="rollback-model-name">{label}</span><Check size={17}/>
   </button>
   {!data.demo&&data.user.role==='admin'&&
    <button type="button" className="rollback-model-row" role="menuitem" onClick={()=>{close();navigate('settings',undefined,'ai')}}>
     <Settings2 size={18}/><span>Paramètres de l’IA</span>
    </button>}
   <div className="rollback-model-usage"><span>Utilisation</span>
    {openedOnce&&<AiUsageMeter demo={data.demo} cabinet={data.tenant.name} refreshKey="model-menu" onManage={()=>{close();navigate('settings',undefined,'usage')}}/>}
   </div>
  </div>
 </>;
}
