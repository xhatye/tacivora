import {useEffect,useRef,useState} from 'react';
import {ArrowRight,CalendarDays,ChevronDown,Clock3,FileText,FolderOpen,Pause,Play,UserRound} from 'lucide-react';
import './editorial-cases.css';

export function IncludedSection(){
 return <section className="pv-handover-summary pv-container" id="reprise-dossier" aria-labelledby="pv-handover-title" data-section="included">
  <div className="pv-handover-copy">
   <h2 id="pv-handover-title">Reprendre le suivi des justificatifs</h2>
   <p>Thomas reprend le dossier Atelier Lumière pendant la collecte des justificatifs. Il retrouve la relance prévue et, dans l’entretien de Camille, le dossier partagé où vérifier les pièces reçues.</p>
   <a href="/demo?vue=tva&reprise=demo-vat-atelier" className="pv-btn pv-dark">Ouvrir le dossier de démonstration <ArrowRight size={17} aria-hidden="true"/></a>
  </div>
  <div className="pv-handover-frame">
   <article className="pv-handover-card" aria-labelledby="pv-handover-action">
    <header className="pv-handover-client">
     <span className="pv-handover-folder"><FolderOpen size={22} aria-hidden="true"/></span>
     <div><strong>Atelier Lumière</strong><small>Dossier de démonstration</small></div>
    </header>
    <div className="pv-handover-plan">
     <span className="pv-handover-label">Prochaine action</span>
     <h3 id="pv-handover-action">Relancer Julie via la messagerie du cabinet</h3>
     <dl className="pv-handover-facts">
      <div><dt><UserRound size={18} aria-hidden="true"/> Responsable</dt><dd>Thomas Bernard</dd></div>
      <div><dt><CalendarDays size={18} aria-hidden="true"/> Échéance</dt><dd>Mardi</dd></div>
     </dl>
     <p className="pv-handover-pending"><Clock3 size={16} aria-hidden="true"/> Second envoi de justificatifs attendu</p>
    </div>
    <details className="pv-handover-source">
     <summary><FileText size={17} aria-hidden="true"/> Voir l’extrait de l’entretien <ChevronDown size={16} aria-hidden="true"/></summary>
     <div>
      <strong>Entretien de Camille Moreau</strong>
      <small>Fiche validée par Léa Martin</small>
      <blockquote>« Les justificatifs en attente sont centralisés dans le dossier partagé “Atelier Lumière / Pièces à recevoir”. Camille met à jour la liste de suivi chaque vendredi. »</blockquote>
     </div>
    </details>
   </article>
  </div>
 </section>;
}

const caseStudies=[
 {id:'depart',label:'Départ d’un collaborateur',title:'Transmettre les dossiers avant le départ',
  description:'Le collaborateur consigne les habitudes de ses clients, les contrôles récurrents et les actions encore ouvertes.'},
 {id:'absence',label:'Congé ou absence',title:'Organiser un remplacement',
  description:'Le remplaçant voit quels clients relancer, à quelle date et où retrouver les justificatifs.'},
 {id:'arrivee',label:'Arrivée dans l’équipe',title:'Confier un portefeuille à un collègue',
  description:'Le collègue consulte la dernière revue des dossiers et utilise la checklist pour prioriser les premiers contrôles.'},
];

export function EditorialCases(){
 return <section className="pv-cases pv-container" id="cas-usage" aria-labelledby="pv-cases-title" data-section="situations">
  <div className="pv-case-heading"><h2 id="pv-cases-title">Trois situations de passation au cabinet</h2></div>
  <div className="pv-case-grid">
   <figure className="pv-case-visual">
    <div className="pv-case-tablet">
     <img className="pv-case-tablet-photo" src="/brand/passation-ipad-frame.webp"
      srcSet="/brand/passation-ipad-frame-760.webp 760w, /brand/passation-ipad-frame.webp 1448w"
      sizes="(max-width: 840px) 100vw, (max-width: 1440px) 54vw, 720px"
      width={1448} height={1086} loading="lazy" decoding="async"
      alt="Une femme consulte le dossier Atelier Lumière dans Tacivora sur un iPad."/>
     <img className="pv-case-tablet-screen" src="/product/atelier-lumiere-ipad.webp"
      width={1024} height={768} loading="lazy" decoding="async" alt=""/>
    </div>
    <figcaption>Dossier de démonstration · Atelier Lumière</figcaption>
   </figure>
   <ul className="pv-case-list">
    {caseStudies.map(({id,label,title,description})=><li key={id}>
     <a className="pv-case" href={`/decouvrir?cas=${id}`}>
      <div><span>{label}</span><h3>{title}</h3><p>{description}</p></div>
      <ArrowRight size={20} aria-hidden="true"/>
     </a>
    </li>)}
   </ul>
  </div>
 </section>;
}

const previews=[
 {src:"/product/portfolio-accueil.webp",title:"L’accueil du logiciel",text:"Les priorités du cabinet, les dossiers récents et les prochaines actions."},
 {src:'/product/portfolio-dossier.webp',title:'Le dossier client',text:'Les consignes validées et les actions à suivre.'},
 {src:'/product/portfolio-entretien.webp',title:'L’entretien guidé',text:'Les questions et les réponses du collaborateur.'},
 {src:'/product/portfolio-fiche.webp',title:'La fiche relue',text:'La consigne validée et le lien vers sa source.'},
 {src:'/product/portfolio-passations.webp',title:'Le suivi des passations',text:'Les dossiers et les étapes encore à traiter.'},
 {src:'/product/portfolio-tva.webp',title:'La reprise TVA',text:'Les échéances et les prochaines actions par dossier.'},
 {src:'/product/portfolio-recherche.webp',title:'La recherche sourcée',text:'Choisissez un dossier et posez votre question.'},
];

function AssistantClip({active,playing,reduced}:{active:boolean;playing:boolean;reduced:boolean}){
 const ref=useRef<HTMLVideoElement>(null);
 useEffect(()=>{
  const video=ref.current;
  if(!video)return;
  if(!active||reduced){
   video.pause();
   video.style.opacity='0';
   if(video.readyState)video.currentTime=0;
  } else if(playing){
   if(!video.src)video.src='/product/assistant.mp4';
   video.play().catch(()=>{video.style.opacity='0'});
  } else video.pause();
 },[active,playing,reduced]);
 return <video muted playsInline preload="none" aria-hidden="true" ref={ref}
    style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none',opacity:0}}
    onPlaying={e=>{e.currentTarget.style.opacity='1'}}
    onError={e=>{e.currentTarget.style.opacity='0'}}/>;
}

export function OfferGallery(){
 const [index,setIndex]=useState(0);
 const [paused,setPaused]=useState(false);
 const [visible,setVisible]=useState(false);
 const [pageVisible,setPageVisible]=useState(true);
 const [reduced,setReduced]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 const preview=previews[index];
 const playing=visible&&pageVisible&&!paused&&!reduced;

 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const updateMotion=()=>setReduced(media.matches);
  const updateVisibility=()=>setPageVisible(!document.hidden);
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.2});
  if(root.current)observer.observe(root.current);
  updateMotion();
  updateVisibility();
  media.addEventListener('change',updateMotion);
  document.addEventListener('visibilitychange',updateVisibility);
  return ()=>{
   observer.disconnect();
   media.removeEventListener('change',updateMotion);
   document.removeEventListener('visibilitychange',updateVisibility);
  };
 },[]);

 return <div ref={root} className="pv-offer-gallery" role="region" aria-roledescription="diaporama" aria-label="Aperçus du logiciel" data-playing={playing}>
   <div className="pv-offer-picture">
    {previews.map((slide,i)=><div key={slide.src} className={'pv-gallery-slide'+(index===i?' is-current':'')} aria-hidden={index!==i}>
     <img src={slide.src} alt={slide.title+' dans le cabinet de démonstration Tacivora'} width={1400} height={1000} loading="lazy" decoding="async"/>
     {slide.src.endsWith("/portfolio-recherche.webp")&&<AssistantClip active={index===i} playing={playing} reduced={reduced}/>}
    </div>)}
   </div>
   <div className="pv-gallery-caption" aria-live={paused||reduced?'polite':'off'}>
    <div><strong>{preview.title}</strong><span>{preview.text}</span></div>
    <span>{index+1} / {previews.length}</span>
   </div>
   <div className="pv-gallery-playback">
    <div className="pv-gallery-segments" role="group" aria-label="Choisir un aperçu">
     {previews.map((slide,i)=><button type="button" key={slide.src} aria-label={'Voir '+slide.title.toLowerCase()} aria-pressed={index===i} data-seen={i<index} onClick={()=>setIndex(i)}>
      <span aria-hidden="true">{index===i&&<i onAnimationEnd={()=>setIndex(current=>(current+1)%previews.length)}/>}</span>
     </button>)}
    </div>
    {!reduced&&<button className="pv-gallery-pause" type="button" aria-label={paused?'Reprendre le défilement':'Mettre le diaporama en pause'} onClick={()=>setPaused(value=>!value)}>
     {paused?<Play size={15} aria-hidden="true"/>:<Pause size={15} aria-hidden="true"/>}
    </button>}
   </div>
 </div>;
}
