import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Check,Compass,MapPin,Monitor,Moon,Search,Sun,X} from 'lucide-react';
import {tourSteps,tourStorageKey} from './tour-model';
import {hasPersonalVat} from './workbench-model';
import type {State,View} from './types';
import type {AppearanceMode} from './WorkspaceAppearance';
import {useSearchExample} from './SearchSurface';
import './guided-tour.css';

type Bounds={left:number;top:number;width:number;height:number};

function spotlight(target:DOMRect,panel:DOMRect):Bounds|null{
  const left=Math.max(8,target.left-5);
  const top=Math.max(8,target.top-5);
  const right=Math.min(innerWidth-8,target.right+5);
  const bottom=Math.min(innerHeight-8,target.bottom+5);
  const frame={left,top,width:right-left,height:bottom-top};
  let candidates=[frame];
  if(right>panel.left-8&&bottom>panel.top-8&&left<panel.right+8&&top<panel.bottom+8){
    candidates=[
      {...frame,width:panel.left-8-left},
      {...frame,left:panel.right+8,width:right-panel.right-8},
      {...frame,height:panel.top-8-top},
      {...frame,top:panel.bottom+8,height:bottom-panel.bottom-8},
    ];
  }
  return candidates.filter(bounds=>bounds.width>=24&&bounds.height>=20)
    .sort((a,b)=>b.width*b.height-a.width*a.height)[0]??null;
}

function visibleArea(bounds:Bounds|null,target:DOMRect){
  if(!bounds)return 0;
  const width=Math.min(target.right,bounds.left+bounds.width)-Math.max(target.left,bounds.left);
  const height=Math.min(target.bottom,bounds.top+bounds.height)-Math.max(target.top,bounds.top);
  return Math.max(0,width)*Math.max(0,height);
}

function TourSearchPreview({prompts}:{prompts:string[]}){
  const example=useSearchExample(prompts,false);
  return <div className="gt-search-preview" aria-hidden="true"><Search size={17}/>
    <div className="gt-search-window">
      {example.previous&&<span key={'old-'+example.previous} className="search-example-leaving">{example.previous}</span>}
      <span key={example.current} className={example.previous?'search-example-entering':undefined}>{example.current}</span>
    </div>
  </div>;
}

export default function GuidedTour({data,request,navigate,mode,chooseMode,onActiveChange}:{
  onActiveChange:(active:boolean)=>void;data:State;request:number;navigate:(view:View,client?:string,tab?:string)=>void;
  mode:AppearanceMode;chooseMode:(mode:AppearanceMode)=>void;
}){
  const steps=useMemo(()=>tourSteps(data.user.role),[data.user.role]);
  const key=tourStorageKey(data.user.id,data.tenant.id||data.user.tenant||data.tenant.name,data.user.role,data.demo);
  const [index,setIndex]=useState<number|null>(null);
  const [highlight,setHighlight]=useState<{selector:string;index:number;bounds:Bounds}|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const panel=useRef<HTMLElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const opener=useRef<HTMLElement|null>(null);
  const step=index===null?null:steps[index];
  const open=step!==null;
  useEffect(()=>{onActiveChange(open);return ()=>onActiveChange(false)},[open,onActiveChange]);
  const personalVat=data.user.role==='reader'&&hasPersonalVat(data);

  useEffect(()=>{
    const query=new URLSearchParams(window.location.search);
    if(request>0||query.has('billing')||query.has('agreement')||query.get('dictee')==='1'||query.get('vue')==='tva'||query.get('parcours')==='tva'||personalVat)return;
    try{if(localStorage.getItem(key)==='done')return}catch{/* Tour is available when storage is blocked. */}
    const blocked=()=>document.querySelector('.section-intro,.tc-banner,dialog[open],[aria-modal="true"]');
    let timer:number|undefined;
    const observer=new MutationObserver(schedule);
    function schedule(){
      if(timer!==undefined||blocked())return;
      timer=window.setTimeout(()=>{
        timer=undefined;
        if(blocked())return;
        observer.disconnect();
        setIndex(0);
      },500);
    }
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
    schedule();
    return ()=>{window.clearTimeout(timer);observer.disconnect()};
  },[key,request,personalVat]);

  useEffect(()=>{
    if(request>0){setHighlight(null);setIndex(0)}
  },[request]);

  useLayoutEffect(()=>{
    const element=dialog.current;
    if(!open||!element)return;
    opener.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    element.showModal();
    return ()=>element.close();
  },[open]);

  useLayoutEffect(()=>{
    if(!step)return;
    navigate(step.view,undefined,step.tab);
    heading.current?.focus({preventScroll:true});
  },[navigate,step]);

  useEffect(()=>{
    if(!step||index===null||!panel.current)return;
    const stepIndex=index;
    const card=panel.current;
    let cleanup:undefined|(()=>void);
    const frame=requestAnimationFrame(()=>{
      const main=document.getElementById('main-content');
      const primary=main?.querySelector(step.target);
      const selector=primary?step.target:step.fallback;
      const target=primary||(selector?main?.querySelector(selector):null);
      if(!target||!selector)return;
      const preferred=step.view==='assistant'?'top':'bottom';
      const measure=()=>{
        const targetBounds=target.getBoundingClientRect();
        card.dataset.placement=preferred;
        if(!targetBounds.width||!targetBounds.height){setHighlight(null);return}
        let bounds=spotlight(targetBounds,card.getBoundingClientRect());
        if(visibleArea(bounds,targetBounds)<targetBounds.width*targetBounds.height){
          card.dataset.placement=preferred==='top'?'bottom':'top';
          const alternative=spotlight(targetBounds,card.getBoundingClientRect());
          if(visibleArea(alternative,targetBounds)>visibleArea(bounds,targetBounds))bounds=alternative;
          else card.dataset.placement=preferred;
        }
        setHighlight(bounds?{selector,index:stepIndex,bounds}:null);
      };
      const targetBounds=target.getBoundingClientRect();
      const cardBounds=card.getBoundingClientRect();
      const covered=targetBounds.left<cardBounds.right&&targetBounds.right>cardBounds.left
        &&targetBounds.bottom>cardBounds.top-8&&targetBounds.top<cardBounds.bottom;
      if(targetBounds.top<64||targetBounds.top>innerHeight-80||(covered&&preferred==='bottom')){
        window.scrollTo({top:Math.max(0,window.scrollY+targetBounds.top-84),behavior:'instant'});
      }
      measure();
      const observer=new ResizeObserver(measure);
      observer.observe(card);
      observer.observe(target);
      window.addEventListener('resize',measure);
      window.addEventListener('scroll',measure,true);
      cleanup=()=>{
        observer.disconnect();
        window.removeEventListener('resize',measure);
        window.removeEventListener('scroll',measure,true);
      };
    });
    return ()=>{
      cancelAnimationFrame(frame);
      cleanup?.();
    };
  },[step,index]);

  function close(){
    try{localStorage.setItem(key,'done')}catch{/* Close also works without storage. */}
    dialog.current?.close();
    if(opener.current?.isConnected)opener.current.focus({preventScroll:true});
    setHighlight(null);
    setIndex(null);
  }

  function change(next:number){
    setIndex(next);
  }

  if(index===null||!step)return null;
  const last=index===steps.length-1;

  return <dialog ref={dialog} className="gt-layer" aria-labelledby="gt-title" aria-describedby="gt-copy" onCancel={event=>{event.preventDefault();close()}}>
    {highlight?.index===index&&<div className="gt-spotlight" data-target={highlight.selector} style={highlight.bounds} aria-hidden="true"/>}
    <section ref={panel} className="gt-panel" data-placement={step.view==='assistant'?'top':undefined}>
      <header className="gt-header">
        <span className="gt-label"><Compass size={17}/> Visite guidée</span>
        <button type="button" className="gt-close" aria-label="Fermer la visite guidée" onClick={close}><X size={20}/></button>
      </header>
      <div className="gt-step"><span>{step.location}</span><span>Étape {index+1} sur {steps.length}</span></div>
      <progress className="gt-progress" value={index+1} max={steps.length} aria-label="Progression de la visite"/>
      <div className="gt-content" key={index}>
        <h2 ref={heading} tabIndex={-1} id="gt-title">{step.title}</h2>
        <p id="gt-copy">{step.text}</p>
        {step.prompts&&<TourSearchPreview prompts={step.prompts}/>}
        {last?<p className="gt-relaunch">{step.example}</p>:<div className="gt-example">
          <MapPin size={17} aria-hidden="true"/>
          <div><strong>Exemple fictif</strong><p>{step.example}</p></div>
        </div>}
      </div>
      {index===0&&<div className="gt-theme" role="group" aria-label="Apparence">
        {([{id:'system',label:'Système',Icon:Monitor},{id:'light',label:'Clair',Icon:Sun},{id:'dark',label:'Sombre',Icon:Moon}] as const)
          .map(({id,label,Icon})=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>chooseMode(id)}><Icon size={15}/>{label}</button>)}
      </div>}
      <footer className="gt-footer">
        <button type="button" className="gt-skip" onClick={close}>Passer la visite</button>
        <div className="gt-actions">
          {index>0&&<button type="button" className="gt-back" onClick={()=>change(index-1)}>Précédent</button>}
          {last?<button type="button" className="gt-next" onClick={()=>{close();navigate('clients')}}>Ouvrir les dossiers <Check size={16}/></button>
            :<button type="button" className="gt-next" onClick={()=>change(index+1)}>{index===0?'Commencer':'Suivant'}</button>}
        </div>
      </footer>
    </section>
  </dialog>;
}
