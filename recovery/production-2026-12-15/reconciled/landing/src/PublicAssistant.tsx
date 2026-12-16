import {useEffect,useRef,useState,type FormEvent,type KeyboardEvent} from 'react';
import {Minus,RotateCcw,Send,X} from 'lucide-react';
import {askPublicAi,type PublicAiAnswer} from './public-ai-client';
import './public-assistant.css';
import './public-assistant-welcome.css';
import './presentation-motion.css';

type Exchange={id:number;question:string;answer:PublicAiAnswer};
const MAX_QUESTION=600;
const suggestions=['Comment fonctionne une passation ?', 'Quels sont les tarifs ?', 'Comment essayer avec mon équipe ?'];
export default function PublicAssistant(){
 const[read,setRead]=useState(false),[ready,setReady]=useState(false);
 const[open,setOpen]=useState(false),[draft,setDraft]=useState(''),[exchanges,setExchanges]=useState<Exchange[]>([]);
 const launcher=useRef<HTMLButtonElement>(null),input=useRef<HTMLTextAreaElement>(null),log=useRef<HTMLDivElement>(null),panel=useRef<HTMLElement>(null),counter=useRef(0);
 const[pending,setPending]=useState(false),[error,setError]=useState('');
 const active=useRef<AbortController|null>(null);
 useEffect(()=>()=>active.current?.abort(),[]);
 useEffect(()=>{if(!open)return;setRead(true);if(ready)return;const timer=setTimeout(()=>setReady(true),matchMedia('(prefers-reduced-motion: reduce)').matches?0:650);return()=>clearTimeout(timer)},[open,ready]);
 useEffect(()=>{if(!open||!ready)return;const frame=requestAnimationFrame(()=>input.current?.focus({preventScroll:true}));return()=>cancelAnimationFrame(frame)},[open,ready]);
 useEffect(()=>{if(!open)return;const viewport=window.visualViewport;const resize=()=>{panel.current?.style.setProperty('--tg-visible-height',(viewport?.height||window.innerHeight)+'px');panel.current?.style.setProperty('--tg-keyboard-offset',Math.max(0,window.innerHeight-(viewport?.height||window.innerHeight)-(viewport?.offsetTop||0))+'px')};resize();viewport?.addEventListener('resize',resize);viewport?.addEventListener('scroll',resize);return()=>{viewport?.removeEventListener('resize',resize);viewport?.removeEventListener('scroll',resize)}},[open]);
 useEffect(()=>{if(open&&log.current)log.current.scrollTop=log.current.scrollHeight},[open,exchanges,error,pending]);
 function close(){setOpen(false);requestAnimationFrame(()=>launcher.current?.focus({preventScroll:true}))}
 async function ask(value:string){
  const question=value.trim();
  if(!question||active.current)return;
  const request=new AbortController();
  active.current=request;
  setDraft(question);setError('');setPending(true);
  try{
   const history=exchanges.slice(-3).map(exchange=>({question:exchange.question,answer:exchange.answer.paragraphs.join(' ').slice(0,1800)}));
   const answer=await askPublicAi<PublicAiAnswer>('assistant',{question,history},request.signal);
   if(active.current!==request)return;
   const id=++counter.current;
   setExchanges(items=>[...items.slice(-11),{id,question,answer}]);setDraft('');
  }catch(cause){if(active.current===request)setError((cause as Error).message)}
  finally{if(active.current===request){active.current=null;setPending(false);input.current?.focus({preventScroll:true})}}
 }
 function send(e?:FormEvent){e?.preventDefault();void ask(draft)}
 function keyDown(e:KeyboardEvent){if(e.key==='Escape'){e.stopPropagation();close()}}
 function reset(){active.current?.abort();active.current=null;setPending(false);setError('');setExchanges([]);setDraft('');input.current?.focus({preventScroll:true})}
 return <div className="tg-widget">{open&&<section className="tg-panel" id="tacivora-guide" role="dialog" aria-modal="false" aria-labelledby="tg-title" ref={panel} onKeyDown={keyDown} aria-busy={!ready}>
  {!ready?<div className="tg-starting"><button className="tg-icon tg-loading-close" type="button" onClick={close} aria-label="Réduire le guide"><Minus size={21}/></button><div role="status"><span className="tg-loading-spinner" aria-hidden="true"/><p>Ouverture du guide…</p></div></div>:<>
  <header className="tg-header"><span className="tg-mark"><img src="/brand/tacivora-symbol.svg" alt="" width={24} height={24}/></span><div><h2 id="tg-title">Assistant Tacivora</h2><span>Assistant IA du produit</span></div><button className="tg-icon" type="button" onClick={reset} disabled={!exchanges.length&&!draft} aria-label="Recommencer la discussion" title="Recommencer"><RotateCcw size={17}/></button><button className="tg-icon" type="button" onClick={close} aria-label="Réduire le guide" title="Réduire"><Minus size={21}/></button></header>
  <div className="tg-log" ref={log} role="log" tabIndex={0} aria-label="Discussion avec le guide Tacivora" aria-live="polite" aria-relevant="additions" aria-atomic="false">
   <div className="tg-greeting"><div className="tg-answer"><p>Bonjour ! Posez-moi vos questions sur les passations, la démo ou les abonnements de Tacivora.</p></div><span>Tacivora · Message d’accueil</span></div>
   {!exchanges.length&&<div className="tg-initial-topics">{suggestions.map(question=><button type="button" key={question} disabled={pending} onClick={()=>void ask(question)}>{question}</button>)}</div>}
   {exchanges.map(exchange=><div className="tg-exchange" key={exchange.id}><div className="tg-user"><span className="tg-sr">Vous : </span>{exchange.question}</div><div className="tg-answer"><span className="tg-answer-label">RÉPONSE IA</span>{exchange.answer.paragraphs.map((text,i)=><p key={i}>{text}</p>)}{!!exchange.answer.links.length&&<div className="tg-links">{exchange.answer.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>}</div></div>)}
   {pending&&<div className="tg-answer" role="status">Réponse en cours…</div>}
   {error&&<div className="tg-answer" role="alert"><p>{error}</p><a href="/contact">Contacter Tacivora</a></div>}
  </div>
  <footer className="tg-compose"><form onSubmit={send}><label htmlFor="tg-question" className="tg-sr">Votre question sur Tacivora</label><textarea ref={input} id="tg-question" name="question" rows={2} maxLength={MAX_QUESTION} value={draft} readOnly={pending} onChange={e=>setDraft(e.target.value)} placeholder="Posez votre question sur Tacivora…" autoComplete="off" onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/><div className="tg-compose-actions"><span>{draft.length>500?`${draft.length} / ${MAX_QUESTION}`:'Sur le produit, sans dossier client'}</span><button className="tg-send" type="submit" aria-label="Envoyer la question" disabled={pending||!draft.trim()}><Send size={17}/></button></div></form><p>Vos messages sont envoyés à l’IA. Aucune donnée client.<a href="/confidentialite#guide-du-site" aria-label="Confidentialité du guide">En savoir plus</a></p></footer>
 </>}
 </section>}
 <button ref={launcher} className={'tg-launcher'+(open?' is-open':'')} type="button" onClick={()=>open?close():setOpen(true)} aria-label={open?'Fermer le guide Tacivora':'Ouvrir le guide Tacivora'} aria-describedby={!read?'tg-unread-note':undefined} aria-expanded={open} aria-haspopup="dialog" aria-controls={open?'tacivora-guide':undefined}>{open?<X size={23}/>:<><svg className="tg-chat-symbol" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4C8.8 4 3 8.9 3 15c0 2.5 1 4.8 2.7 6.7L4 28l7-3.2c1.5.5 3.2.8 5 .8 7.2 0 13-4.8 13-10.6S23.2 4 16 4Z" fill="white" stroke="none"/><g fill="#24262b" stroke="none"><circle cx="10" cy="15" r="1.7"/><circle cx="16" cy="15" r="1.7"/><circle cx="22" cy="15" r="1.7"/></g></svg>{!read&&<span className="tg-unread" aria-hidden="true">1</span>}<span className="tg-sr">Une question ?</span></>}</button>{!read&&<span id="tg-unread-note" className="tg-sr">Un message d’accueil non lu</span>}</div>
}
