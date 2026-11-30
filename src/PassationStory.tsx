import {useEffect,useRef,useState} from 'react';
import {BookOpen,Check,CheckCheck,FileText,Link2,MessageSquare,Pause,Play,RotateCcw,Search,ShieldCheck} from 'lucide-react';

const scenes=[
  {title:'Camille explique',caption:'Elle raconte la particularité de son dossier.',person:'Camille · collaboratrice sortante',initials:'CM'},
  {title:'Tacivora rassemble les explications',caption:'Ses explications et ses documents sont réunis.',person:'Tacivora · dossier Atelier Nord',initials:'T'},
  {title:'Nora vérifie',caption:'La responsable relit la fiche et sa source.',person:'Nora · responsable de mission',initials:'NP'},
  {title:'Thomas reprend',caption:'Il consulte la fiche et les actions à terminer.',person:'Thomas · nouveau collaborateur',initials:'TB'},
];

export default function PassationStory(){
  const[scene,setScene]=useState(0),[playing,setPlaying]=useState(false),[cycle,setCycle]=useState(0),[reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root=useRef<HTMLDivElement>(null),started=useRef(false),remaining=useRef(4800);
  useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>{setReduced(media.matches);if(media.matches)setPlaying(false)};media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[]);
  useEffect(()=>{if(!root.current||reduced)return;const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting&&!started.current){started.current=true;setPlaying(true)}else if(!entry.isIntersecting)setPlaying(false)},{threshold:.45});observer.observe(root.current);return()=>observer.disconnect()},[reduced]);
  useEffect(()=>{remaining.current=4800},[scene,cycle]);
  useEffect(()=>{if(!playing||reduced)return;const began=performance.now();const timer=window.setTimeout(()=>{if(scene===3)setPlaying(false);else setScene(s=>s+1)},remaining.current);return()=>{window.clearTimeout(timer);remaining.current=Math.max(0,remaining.current-(performance.now()-began))}},[scene,playing,cycle,reduced]);
  useEffect(()=>{const pause=()=>{if(document.hidden)setPlaying(false)};document.addEventListener('visibilitychange',pause);return()=>document.removeEventListener('visibilitychange',pause)},[]);
  function choose(index:number){started.current=true;setPlaying(false);setScene(index);setCycle(c=>c+1)}
  function replay(){started.current=true;setScene(0);setCycle(c=>c+1);setPlaying(!reduced)}
  const current=scenes[scene];
  return <div ref={root} className={'ts-story'+(playing?' is-playing':'')} aria-label="Exemple animé d’une passation de dossier">
    <div className="ts-story-top"><span><span className="ts-live-dot"/>UNE PASSATION, EN IMAGES</span><span>Exemple fictif</span></div>
    <div className="ts-scene-head"><span className="ts-actor">{current.initials}</span><div><span>ÉTAPE {scene+1} SUR 4</span><strong>{current.person}</strong></div></div>
    <div className="ts-scene" key={scene+'-'+cycle} aria-live={playing?'off':'polite'}>
      {scene===0?<div className="ts-capture"><div className="ts-interview-label"><MessageSquare size={20}/><span>Entretien de passation</span></div><h3>« Que faut-il savoir<br/>sur ce client ? »</h3><div className="ts-chat"><span className="lp-avatar lp-avatar-c">CM</span><p>« Il envoie ses pièces en <mark>deux fois.</mark> Pense à vérifier le second envoi avant la clôture. »</p></div><div className="ts-document ts-stagger"><FileText size={24}/><span>Note de passation.md<small>Le document de Camille</small></span><Check size={16}/></div></div>:
      scene===1?<div className="ts-collect"><div className="ts-mini-sources"><span><MessageSquare size={20}/>Entretien</span><span><FileText size={20}/>Document</span></div><div className="ts-collect-connector"><span/><span/><i></i></div><div className="ts-knowledge ts-stagger"><div className="ts-card-type"><BookOpen size={20}/>FICHE À RELIRE<span>Brouillon</span></div><h3>Réception des pièces</h3><p>Vérifier les <mark>deux envois</mark> avant de clôturer le dossier.</p><div className="ts-source"><Link2 size={16}/>Entretien de Camille + note jointe</div></div></div>:
      scene===2?<div className="ts-review"><div className="ts-knowledge"><div className="ts-card-type"><BookOpen size={20}/>FICHE À RELIRE</div><h3>Réception des pièces</h3><p>Vérifier les deux envois avant de clôturer le dossier.</p><div className="ts-quote"><Link2 size={16}/><span>Source de Camille<q>Il envoie ses pièces en deux fois.</q></span></div></div><div className="ts-approved ts-stagger"><span className="ts-check-seal"><ShieldCheck size={24}/></span><div><strong>Relue par Nora</strong><span>La fiche peut être transmise.</span></div><Check size={24}/></div></div>:
      <div className="ts-retrieve"><div className="ts-query"><Search size={20}/><span>Que vérifier avant la clôture ?</span></div><div className="ts-knowledge ts-stagger"><div className="ts-card-type"><ShieldCheck size={20}/>FICHE VALIDÉE</div><h3>Vérifier les deux envois.</h3><p>La particularité du client est conservée, avec sa source.</p><div className="ts-source"><Link2 size={16}/>Entretien de Camille</div></div><div className="ts-task ts-stagger"><span><CheckCheck size={20}/></span><div><strong>Prochaine action de Thomas</strong><span>Confirmer la réception du second envoi.</span></div></div></div>}
    </div>
    <div className="ts-scene-caption"><strong>{current.title}</strong><p>{current.caption}</p></div>
    <div className="ts-story-controls"><div className="ts-scene-select" role="group" aria-label="Choisir une étape de l’animation">{scenes.map((s,i)=><button key={s.title} onClick={()=>choose(i)} aria-label={`${i+1}. ${s.title}`} aria-pressed={scene===i} className={scene===i?'selected':''}><span>{i+1}</span><i style={{animationPlayState:playing?'running':'paused'}} key={cycle+'-'+scene}/></button>)}</div><button className="ts-motion-button" onClick={()=>{started.current=true;if(scene===3&&!playing)replay();else setPlaying(p=>!p)}} aria-label={reduced?'Lecture automatique désactivée':playing?'Mettre l’animation en pause':'Lire l’animation'} disabled={reduced} title={reduced?'Animations réduites selon votre préférence':undefined}>{playing?<Pause size={16}/>:<Play size={16}/>}</button><button className="ts-motion-button" onClick={replay} aria-label="Revoir l’animation depuis le début"><RotateCcw size={16}/></button></div>
  </div>
}
