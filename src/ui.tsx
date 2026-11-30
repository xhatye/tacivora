import {useEffect,useId,useRef,type ReactNode,type KeyboardEvent} from 'react';
import {X,Check,ChevronDown,LoaderCircle} from 'lucide-react';
import type {User} from './types';
export function Brand({compact=false}:{compact?:boolean}){return <div className="brand"><img src="/brand/tacivora-symbol.svg" alt="" width="40" height="40"/>{!compact&&<span>tacivora<span className="brand-period">.</span></span>}</div>}
export function Avatar({user,small=false}:{user:Pick<User,'initials'|'name'>;small?:boolean}){const tone=Array.from(user.name).reduce((sum,char)=>sum+char.charCodeAt(0),0)%4;return <span className={'avatar'+(small?' small':'')} data-tone={tone} title={user.name}>{user.initials}</span>}
export function Badge({status}:{status:string}){const labels:Record<string,string>={invalidated:'Sources à vérifier',published:'Validée',archived:'Archivée',draft:'Brouillon',review:'À valider',collecte:'En collecte',revue:'En revue',prête:'Prête à transmettre',clôturée:'Transmise',archivée:'Archivée',answered:'Source retrouvée',insufficient:'À documenter',partial:'À vérifier'};return <span data-status={status} className={'badge '+(status==='published'||status==='clôturée'||status==='Transmis'||status==='answered'?'complete':status==='invalidated'||status==='review'||status==='revue'||status==='En revue'?'review':'')}><i/>{labels[status]||status}</span>}
export function Button({children,onClick,variant='',disabled=false,type='button',className=''}:{children:ReactNode;onClick?:()=>void;variant?:string;disabled?:boolean;type?:'button'|'submit';className?:string}){return <button type={type} onClick={onClick} disabled={disabled} className={`button ${variant} ${className}`}>{children}</button>}

export function moveBetweenTabs(event:KeyboardEvent<HTMLDivElement>) {
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const tabs=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
  const index=tabs.findIndex(tab=>tab===event.target);
  if(index<0)return;
  event.preventDefault();
  const next=event.key==='Home'?0:event.key==='End'?tabs.length-1
    :(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  tabs[next].focus();
  tabs[next].click();
}
export function Empty({icon,title,description,action}:{icon?:ReactNode;title:string;description:string;action?:ReactNode}){return <div className="empty-state"><div className="empty-icon">{icon||<Check/>}</div><h3>{title}</h3><p>{description}</p>{action}</div>}
export function Modal({title,subtitle,children,onClose,wide=false,className='',footer}:{title:string;subtitle?:string;children:ReactNode;onClose:()=>void;wide?:boolean;className?:string;footer?:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const titleId=useId();

  useEffect(()=>{
    const panel=dialog.current;
    if(!panel)return;
    const previous=document.activeElement;
    panel.showModal();
    (panel.querySelector<HTMLElement>('[data-modal-focus]')??heading.current)?.focus({preventScroll:true});
    return ()=>{
      panel.close();
      if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});
    };
  },[]);

  return <dialog ref={dialog} aria-labelledby={titleId} className={`modal workspace-dialog ${wide?'wide':''} ${className}`}
    onCancel={event=>{event.preventDefault();onClose()}}
    onPointerDown={event=>{if(event.target===event.currentTarget)onClose()}}>
    <div className="workspace-dialog-panel">
      <header className="modal-heading">
        <div><h2 ref={heading} id={titleId} tabIndex={-1}>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Fermer"><X size={19}/></button>
      </header>
      <div className="workspace-dialog-body">{children}</div>
      {footer&&<footer className="workspace-dialog-footer">{footer}</footer>}
    </div>
  </dialog>
}
export function Heading({eyebrow,title,description,action}:{eyebrow:string;title:string;description?:string;action?:ReactNode}){return <header className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</header>}
export function Progress({value,label}:{value:number;label?:string}){return <div className="progress-wrap">{label&&<div className="progress-label"><span>{label}</span><strong>{value}%</strong></div>}<div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label||'Avancement'}><span style={{width:`${value}%`}}/></div></div>}
export function Loading({text='Chargement de votre espace…'}:{text?:string}){return <div className="loading-state"><LoaderCircle className="spin"/><span>{text}</span></div>}
export function SectionTitle({title,count,action,onClick}:{title:string;count?:number;action?:string;onClick?:()=>void}){return <div className="section-title"><h2>{title}{count!==undefined&&<span className="count">{count}</span>}</h2>{action&&<button className="text-button" onClick={onClick}>{action}</button>}</div>}
export const dateFr=(value?:string|null)=>value?new Date(value).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'À définir';
