import {useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,CalendarDays,Check,FileText,FolderOpen,Link2,LogOut,ShieldCheck,UserPlus} from 'lucide-react';
import PublicShell from './PublicShell';
import {SCENARIOS} from './LaunchLanding';
import './public-pathways.css';

const stages=['Choisir le cas','Rédiger','Relire','Reprendre'];
const scenarioIcons=[LogOut,CalendarDays,UserPlus];

export default function GuidedDiscovery(){
  const initial=SCENARIOS.find(item=>item.id===new URLSearchParams(window.location.search).get('cas'))||SCENARIOS[0];
  const [scenario,setScenario]=useState(initial);
  const [step,setStep]=useState(0);
  const [note,setNote]=useState(initial.note);
  const [confirmed,setConfirmed]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const titles=['Quel cas souhaitez-vous explorer ?', 'Rédigez une consigne utile', 'Vérifiez la fiche et sa source', 'Retrouvez la consigne validée'];

  function go(next:number){
    setStep(next);
    if(next===3)document.dispatchEvent(new Event('tacivora:demo-finished'));
    requestAnimationFrame(()=>heading.current?.focus());
  }

  return <PublicShell><main className="pw-page pw-discovery">
    <header className="pw-intro pv-container">
      <div><a className="pw-back" href="/#cas-usage"><ArrowLeft size={16}/> Situations de passation</a>
        <h1>Essayez une passation<br className="pw-break"/> sur un dossier fictif.</h1>
        <p>Choisissez une situation, transmettez une consigne et retrouvez-la du côté du collègue qui reprend.</p></div>
      <aside className="pw-intro-aside"><span className="pw-icon"><ShieldCheck size={21}/></span><div><strong>Exercice sur données fictives</strong><p>Votre texte reste dans cette page jusqu’à sa fermeture.</p></div></aside>
    </header>
    <div className="pv-container pw-discovery-body">
      <ol className="pw-steps" aria-label="Progression du parcours">{stages.map((stage,index)=><li key={stage} aria-current={index===step?'step':undefined} data-done={index<step}><span>{index<step?<Check size={17}/>:index+1}</span><strong>{stage}</strong></li>)}</ol>
      <div className="pw-simulator">
        <section className="pw-sim-main" aria-labelledby="pw-stage">
          <div key={step} className="pw-stage">
            <h2 ref={heading} id="pw-stage" tabIndex={-1}>{titles[step]}</h2>
            {step===0&&<>
              <div className="pw-scenarios">{SCENARIOS.map((item,index)=>{
                const Icon=scenarioIcons[index];
                return <button type="button" key={item.id} aria-pressed={scenario.id===item.id} onClick={()=>{setScenario(item);setNote(item.note);setConfirmed(false)}}>
                  <span className="pw-icon"><Icon size={20}/></span><strong>{item.label}</strong><small>{item.title}</small>{scenario.id===item.id&&<Check className="pw-scenario-selected" size={16}/>}
                </button>;
              })}</div>
              <button className="pv-btn pv-dark" onClick={()=>go(1)}>Ouvrir {scenario.client}<ArrowRight size={17}/></button>
            </>}
            {step===1&&<>
              <p>Indiquez un contrôle, un document à retrouver ou une relance à faire.</p>
              <label className="pw-field">Explication de passation<textarea value={note} rows={4} maxLength={5000} onChange={event=>{setNote(event.target.value);setConfirmed(false)}}/><small>{note.trim().length} caractères · 30 minimum</small></label>
              <div className="pw-inline"><FileText size={17}/> Votre texte servira de source à la fiche.</div>
              <button className="pv-btn pv-dark" disabled={note.trim().length<30} onClick={()=>go(2)}>Préparer le brouillon <ArrowRight size={17}/></button>
            </>}
            {step>=2&&<>
              {step===3&&<p className="pw-question">« {scenario.question} »</p>}
              <article className="pw-document"><span className="pw-inline"><span className="pw-icon">{step===3?<Check size={17}/>:<FileText size={17}/>}</span>{step===3?'Validée dans l’exercice':'Brouillon de passation'}</span><h3>Consigne pour {scenario.client}</h3><p>{note.trim()}</p><div className="pw-source"><Link2 size={17}/><span>Votre explication <small>Source de l’exercice · version 1</small></span></div></article>
              {step===2?<><label className="pw-confirm"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/>J’ai relu la fiche et vérifié sa source.</label><p>Dans votre cabinet, cette relecture revient à un autre membre autorisé.</p><button className="pv-btn pv-dark" disabled={!confirmed} onClick={()=>go(3)}>Simuler la validation <ShieldCheck size={17}/></button></>:<div className="pw-actions"><a className="pv-btn pv-dark" href="/demo">Explorer le cabinet de démo <ArrowRight size={17}/></a><a className="pv-text-link" href="/inscription">Créer mon espace</a></div>}
            </>}
            {step>0&&<button className="pw-back" onClick={()=>go(step-1)}><ArrowLeft size={16}/> Étape précédente</button>}
          </div>
        </section>
        <aside className="pw-sim-aside">
          <span className="pw-icon"><FolderOpen size={23}/></span><h3>{scenario.client}</h3><p>{scenario.title} {scenario.context}</p>
          <dl><div><dt>Question du repreneur</dt><dd>{scenario.question}</dd></div><div><dt>Point à transmettre</dt><dd>{scenario.action}</dd></div></dl>
          <a className="pv-text-link" href="/demo?vue=tva">Voir l’exemple de reprise TVA <ArrowRight size={16}/></a>
        </aside>
      </div>
    </div>
  </main></PublicShell>;
}
