import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {Check,ChevronDown,ChevronRight,Settings2} from 'lucide-react';
import AiUsageMeter from './AiUsageMeter';
import {modelEvent,modelsFor,selectModel,byProvider} from './chat-model';
import type {State,View} from './types';
import './rollback-neutral.css';
import './software-motion.css';
import './chat-model.css';

function Tier({n}:{n:number}){return <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="2" y="3" width="16" height="14" rx="3"/>{[6,10,14].slice(0,n).map(x=><path key={x} d={'M'+x+' 6.5v7'} strokeLinecap="round"/>)}</svg>}
export default function RollbackModelSelector({data,navigate,disabled=false}:{data:State;navigate:(view:View,client?:string,tab?:string)=>void;disabled?:boolean}){
 const id=useId(),anchor=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),sub=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false),[more,setMore]=useState(false),[provider,setProvider]=useState(''),[,refresh]=useState(0);
 const {all,selected}=modelsFor(data);
 const get=(id:string)=>all.find(m=>m.id===id);
 const standard=get('gpt-5.6-terra')||get('gpt-5.6-luna')||get('claude-sonnet-5-5');
 const premium=get('claude-opus-5-5')||(standard?.provider!=='Anthropic'?get('claude-sonnet-5-5'):undefined);
 const tiers=[{title:'Basique',model:standard?all[0]:undefined},{title:'Standard',model:standard||all[0]},{title:'Premium',model:premium}];
 const active=tiers.findIndex(t=>t.model?.id===selected.id);
 const groups=byProvider([...all.slice(1),all[0]]);
 const close=()=>{panel.current?.hidePopover();anchor.current?.focus()};
 const choose=(key:string)=>{selectModel(data,key);close()};
 useEffect(()=>{
  const p=panel.current!;
  const toggle=()=>{const show=p.matches(':popover-open');setOpen(show);if(!show){setProvider('');setMore(false)}else (p.querySelector<HTMLButtonElement>('button[aria-checked=true]')||p.querySelector('button'))?.focus()};
  const update=()=>refresh(i=>i+1);
  p.addEventListener('toggle',toggle);window.addEventListener(modelEvent,update);
  return()=>{p.removeEventListener('toggle',toggle);window.removeEventListener(modelEvent,update)};
 },[]);
 useLayoutEffect(()=>{
  if(!open)return;
  const place=()=>{
   const p=panel.current!,a=anchor.current!.getBoundingClientRect();
   const left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,a.right-p.offsetWidth));
   const top=Math.max(8,Math.min(innerHeight-p.offsetHeight-8,a.top>=p.offsetHeight+12?a.top-p.offsetHeight-5:a.bottom+5));
   Object.assign(p.style,{left:left+'px',top:top+'px',margin:'0'});
   const f=sub.current,r=p.querySelector('[data-vendor][aria-expanded=true]')?.getBoundingClientRect();
   if(f&&r){
    const x=left+p.offsetWidth+232+8<=innerWidth?left+p.offsetWidth-2:left-232+2;
    f.style.left=Math.max(8,x)+'px';f.style.top=Math.max(8,Math.min(r.top,innerHeight-f.offsetHeight-8))+'px';
    f.classList.toggle('inline-models',x<8);
   }
  };
  place();const observer=new ResizeObserver(place);observer.observe(panel.current!);
  window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  return()=>{observer.disconnect();window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true)};
 },[open,more,provider]);
 return <><button ref={anchor} type="button" className="rollback-model-trigger" aria-label="Modèle de l’IA" aria-haspopup="menu" aria-expanded={open} popoverTarget={id} disabled={disabled}><Tier n={active<0?2:active+1}/><span>{tiers[active]?.title||selected.label}</span><ChevronDown size={15}/></button>
 <div ref={panel} id={id} popover="auto" role="menu" aria-label="Modèle de l’IA" className="rollback-model-menu tc-models" onKeyDown={e=>{
 const p=panel.current!,target=e.target as HTMLButtonElement;
 if(provider&&['Escape','ArrowLeft'].includes(e.key)){e.preventDefault();p.querySelector<HTMLButtonElement>('[data-vendor][aria-expanded=true]')?.focus();setProvider('');return}
 if(e.key==='Escape'){e.preventDefault();close()}
 if(e.key==='ArrowRight'&&target.dataset.vendor){e.preventDefault();setProvider(target.dataset.vendor);requestAnimationFrame(()=>sub.current?.querySelector('button')?.focus())}
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const rows=Array.from(p.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));rows[(rows.indexOf(target)+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length]?.focus()}
 }}>
 <div className="rollback-model-heading">Niveau du modèle</div>
 {tiers.map(({title,model},i)=>model&&<button type="button" className="rollback-model-row rollback-model-tier" key={title} role="menuitemradio" aria-checked={selected.id===model.id} onClick={()=>choose(model.id)} onPointerEnter={()=>setProvider('')}><Tier n={i+1}/><span>{title}</span><span className="rollback-model-name">{model.label}{model.eu&&' · UE'}</span>{selected.id===model.id&&<Check size={16}/>}</button>)}
 {all.length>1&&<button type="button" className="rollback-model-row model-more" aria-expanded={more} onClick={()=>{setProvider('');setMore(!more)}}>Plus de modèles<ChevronRight size={16}/></button>}
 {more&&groups.map(({name,models})=><div key={name}>
 <button type="button" className="rollback-model-row vendor-row" data-vendor={name} aria-haspopup="menu" aria-expanded={provider===name} onPointerEnter={e=>{if(e.pointerType==='mouse'&&innerWidth>=760)setProvider(name)}} onClick={()=>setProvider(provider===name&&sub.current?.classList.contains('inline-models')?'':name)}>
 <img src={'/model-icons/'+name+'.svg'} alt="" width="19" height="19"/>{name}<ChevronRight size={16}/></button>
 {provider===name&&<div className="model-flyout" ref={sub} role="menu" aria-label={name}>{models.map(m=><button type="button" role="menuitemradio" className="rollback-model-row" aria-checked={selected.id===m.id} key={m.id} onClick={()=>choose(m.id)}>{m.label}{m.eu&&' · UE'}{selected.id===m.id&&<Check size={16}/>}</button>)}</div>}
 </div>)}
 {!data.demo&&data.user.role==='admin'&&<button type="button" className="rollback-model-row" onClick={()=>{close();navigate('settings',undefined,'models')}}><Settings2 size={18}/><span>Paramètres des modèles</span></button>}
 <div className="rollback-model-usage"><span>Utilisation</span>{open&&<AiUsageMeter demo={data.demo} cabinet={data.tenant.name} refreshKey="model-menu" onManage={()=>{close();navigate('settings',undefined,'usage')}}/>}</div>
 </div></>;
}
