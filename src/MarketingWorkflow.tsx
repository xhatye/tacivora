import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Check,ClipboardCheck,FileText} from 'lucide-react';
import LandingClip from './LandingClip';

const steps=[
  {title:'Documenter',heading:'Consignez ce que vous savez.',text:'L’entretien guidé recueille les habitudes du client, les contrôles et les points encore ouverts.',source:'Entretien de passation',Icon:FileText,clip:'flow-interview',poster:'portfolio-entretien'},
  {title:'Faire relire',heading:'Vérifiez la consigne à deux.',text:'Une autre personne relit la fiche et sa source avant de la valider. Une source modifiée renvoie les fiches concernées en relecture.',source:'Note de collecte · page 1',Icon:ClipboardCheck,clip:'flow-review',poster:'portfolio-fiche'},
  {title:'Reprendre',heading:'Donnez un point de départ.',text:'Le collègue retrouve les fiches validées, les réponses sourcées et les actions ouvertes du dossier.',source:'Collecte des justificatifs',Icon:Check,clip:'flow-search',poster:'portfolio-recherche'},
] as const;

export default function MarketingWorkflow(){
  const story=useRef<HTMLDivElement>(null);
  const [active,setActive]=useState(0);
  const step=steps[active];
  useEffect(()=>{
    const element=story.current;
    const media=matchMedia('(min-width: 961px) and (prefers-reduced-motion: no-preference)');
    if(!element)return;
    let dispose:(()=>void)|undefined;
    let cancelled=false;
    let requested=false;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();
      requested=true;
      void import('./marketing-scroll').then(({mountWorkflowMotion})=>{
        if(!cancelled)dispose=mountWorkflowMotion(element,setActive);
      }).catch(()=>{});
    },{rootMargin:'240px'});
    function followMedia(){
      if(media.matches&&!requested)observer.observe(element!);
      else observer.disconnect();
    }
    followMedia();
    media.addEventListener('change',followMedia);
    return()=>{cancelled=true;media.removeEventListener('change',followMedia);observer.disconnect();dispose?.();};
  },[]);

  function choose(index:number){
    setActive(index);
    const element=story.current;
    if(!element?.matches('[data-scroll-ready]'))return;
    const bounds=element.getBoundingClientRect();
    const journey=bounds.height-innerHeight+80;
    scrollTo({top:scrollY+bounds.top-80+journey*index/(steps.length-1),behavior:'smooth'});
  }

  return <section className="tv-workflow" id="fonctionnement" aria-labelledby="tv-workflow-heading">
    <div className="tv-wrap tv-workflow-intro">
      <p className="tv-kicker">Le parcours de passation</p>
      <h2 id="tv-workflow-heading">Un dossier <em>change de mains.</em></h2>
      <p>Suivez trois moments de la passation du dossier fictif Atelier Lumière.</p>
    </div>
    <div className="tv-workflow-story" ref={story}>
      <div className="tv-workflow-pin tv-wrap">
        <div className="tv-workflow-copy">
          <div className="tv-chapter-controls" role="group" aria-label="Étapes de la passation">
            {steps.map(({title},index)=><button key={title} type="button" aria-pressed={active===index} onClick={()=>choose(index)}>
              <span aria-hidden="true">0{index+1}</span>{title}
            </button>)}
          </div>
          <div className="tv-chapter-copy" key={step.title}>
            <h3>{step.heading}</h3><p>{step.text}</p>
          </div>
          <a className="tv-text-link" href="/decouvrir/">Essayer une passation guidée <ArrowUpRight size={17} aria-hidden="true"/></a>
        </div>
        <div className="tv-blueprint" data-step={active} aria-label="Illustration du dossier fictif Atelier Lumière">
          <div className="tv-blueprint-grid" aria-hidden="true"/>
          <svg className="tv-blueprint-wiring" viewBox="0 0 660 440" fill="none" aria-hidden="true" preserveAspectRatio="none">
            <path d="M0 162h94l51 38h458l57-36M0 292h112l42-38h388l50 45h68M211 0v62l39 39v243l-45 45v51M464 0v62l-39 39v243l45 45v51"/>
            <path className="tv-blueprint-signal" pathLength="1" d="M0 162h94l51 38h123l34 28h135l39 26h66l50 45h68"/>
          </svg>
          <div className="tv-wire-sheet tv-wire-sheet-back" aria-hidden="true"/>
          <div className="tv-wire-sheet tv-wire-sheet-front" aria-hidden="true"/>
          <LandingClip key={step.clip} clip={'/brand/'+step.clip+'.mp4'} poster={'/product/'+step.poster+'.webp'} label={step.title+' · Atelier Lumière'}/>
          <div className="tv-wire-note"><step.Icon size={17} aria-hidden="true"/>{step.source}</div>
        </div>
      </div>
    </div>
  </section>;
}
