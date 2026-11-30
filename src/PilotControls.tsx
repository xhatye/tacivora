import {useEffect,useState,type FormEvent} from 'react';
import {api,download} from './api';
import {emptyPilot,pilotTotals,validatePilot,type PilotReview} from './pilot-metrics';
import './pilot.css';
type Saved=PilotReview&{version:number};
const measurements=[['questions','Questions identiques à tester','Ex. 3 questions préparées avant l’essai.'],['beforeMinutes','Temps total avec votre méthode habituelle (min)','Chronométrez les mêmes recherches, sur un périmètre comparable.'],['afterMinutes','Temps total avec Tacivora (min)','Incluez la consultation des sources et les demandes de complément.'],['preparationMinutes','Temps de préparation et de relecture (min)','Additionnez le temps de toute l’équipe, configuration comprise.'],['answered','Questions ayant reçu une réponse','Vérifiez le contenu avec la personne qui connaît le dossier.'],['correctSources','Réponses avec une source correcte','Ouvrez chaque citation ; elle doit réellement justifier la réponse.'],['beforeFollowups','Demandes de complément · méthode habituelle','Comptez les appels ou messages au collègue qui transmet.'],['afterFollowups','Demandes de complément · Tacivora','Comptez les mêmes échanges pendant l’essai.']] as const;
export default function PilotControls({vat=false,demo=false}:{vat?:boolean;demo?:boolean}={}){
 const defaultScenario=vat?'portfolio':emptyPilot.scenario;
 const[form,setForm]=useState<PilotReview>({...emptyPilot,scenario:defaultScenario}),[version,setVersion]=useState<number|null>(null),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 function apply(saved:Saved|null){setForm(saved?validatePilot(saved):{...emptyPilot,scenario:defaultScenario});setVersion(saved?.version??null);setLoaded(true)}
 useEffect(()=>{let active=true;api<{review:Saved|null}>('/pilot/review').then(r=>{if(active)apply(r.review)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 async function reload(){setBusy(true);setError('');setMessage('');try{apply((await api<{review:Saved|null}>('/pilot/review')).review)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function save(e:FormEvent){e.preventDefault();setError('');setMessage('');setBusy(true);try{const review=validatePilot(form);apply((await api<{review:Saved}>('/pilot/review','PUT',{review,version})).review);setMessage(demo?'Bilan de démonstration enregistré sur cet appareil.':'Bilan enregistré dans votre cabinet.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const totals=pilotTotals(form);
 function downloadResults(){
  const measured=validatePilot(form);
  const format=(value:number|null)=>value===null?'À mesurer':String(value);
  const rows=[
   '# Résultats de la reprise TVA',
   demo?'Démonstration · données fictives':'Mesures déclarées par le cabinet',
   '',
   ...measurements.map(([key,label])=>'- '+label+' — '+format(measured[key])),
   '- Temps net après préparation et relecture — '+(totals.netMinutes===null?'À mesurer':totals.netMinutes+' min'),
   '- Questions avec source correcte — '+(totals.sourceRate===null?'À vérifier':totals.sourceRate+' %'),
   '',
   'Le temps net tient compte de la préparation, de la configuration et de la relecture. Le résultat décrit uniquement le périmètre de cet essai.',
  ];
  download(new Blob([rows.join('\n')],{type:'text/plain;charset=utf-8'}),'tacivora-bilan-tva.txt');
 }
 return <section className="pilot-review">
 {vat?<div className="pilot-vat-protocol">
   <h3>Comparer les mêmes recherches</h3>
   <p>Choisissez un à trois dossiers comparables. Faites les mêmes vérifications avec votre méthode habituelle puis avec Tacivora. Changez l’ordre ou faites intervenir un collègue comparable pour limiter l’effet de mémoire.</p>
   <ol>
     <li>Quelle est l’échéance confirmée pour cette période ?</li>
     <li>Quelles pièces manquent et qui doit relancer le client ?</li>
     <li>Quel contrôle a déjà été fait et où retrouver sa source ?</li>
   </ol>
   <p>{demo?'Les mesures de démonstration restent sur cet appareil.':'Le bilan d’essai est partagé avec l’administration du cabinet.'} Comptez le temps de préparation et de relecture de toute l’équipe.</p>
 </div>:<div className="panel"><span className="eyebrow">MESURER AVANT DE CONTINUER</span><h3>Bilan de votre essai</h3><p>Choisissez une passation, jusqu’à trois dossiers fictifs et une personne pour transmettre, une autre pour relire, puis un collègue pour reprendre. Faites le point après 14 jours.</p><p>Ce bilan est réservé à l’administration du cabinet. Il reste distinct des conditions d’ouverture aux données réelles.</p></div>}
 {error&&<div role="alert" className="form-error">{error} <button type="button" onClick={()=>void reload()} disabled={busy}>Recharger le bilan enregistré</button></div>}
 {!loaded&&!error&&<p role="status">Chargement du bilan…</p>}
 {loaded&&<form onSubmit={save} className="panel"><fieldset disabled={busy}><legend>Périmètre de l’essai</legend><div className="pilot-fields"><label>Situation<select value={form.scenario} onChange={e=>setForm({...form,scenario:e.target.value as PilotReview['scenario']})}><option value="departure">Départ d’un collaborateur</option><option value="absence">Absence ou congé</option><option value="portfolio">Reprise de portefeuille</option></select></label><label>Début<input type="date" value={form.start} onChange={e=>setForm({...form,start:e.target.value})}/></label><label>Bilan prévu le<input type="date" min={form.start||undefined} value={form.end} onChange={e=>setForm({...form,end:e.target.value})}/></label></div></fieldset>
 <fieldset disabled={busy}><legend>Résultats observés</legend><p>Renseignez uniquement des mesures effectuées. Laissez vide ce qui n’a pas encore été testé.</p><div className="pilot-fields">{measurements.map(([key,label,hint])=><label key={key}>{label}<input type="number" min="0" max={key.endsWith('Minutes')?100000:100} step={key.endsWith('Minutes')?'0.1':'1'} value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value===''?null:Number(e.target.value)})}/><small>{hint}</small></label>)}</div></fieldset>
 <div className="pilot-result" aria-live="polite"><div><span>Temps net observé</span><strong>{totals.netMinutes===null?'À mesurer':new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(totals.netMinutes)+' min'}</strong><small>Temps habituel − temps avec Tacivora − préparation.</small></div><div><span>Questions avec source correcte</span><strong>{totals.sourceRate===null?'À vérifier':totals.sourceRate+' %'}</strong><small>Sur l’ensemble des questions testées.</small></div></div><p className="pilot-muted">Un résultat négatif signifie que l’essai a demandé plus de temps qu’il n’en a libéré. Ce bilan décrit cet essai ; il ne calcule pas un bénéfice financier.</p>
 <fieldset disabled={busy}><legend>Décider de la suite</legend><label>Décision du cabinet<select value={form.decision} onChange={e=>setForm({...form,decision:e.target.value as PilotReview['decision']})}><option value="pending">Bilan à faire</option><option value="continue">Souhaite continuer au tarif discuté</option><option value="adjust">Ajuster puis refaire un essai</option><option value="stop">Arrêter</option></select></label><label>Points à améliorer<textarea maxLength={1000} rows={3} value={form.blockers} onChange={e=>setForm({...form,blockers:e.target.value})} placeholder="Problèmes de parcours, informations manquantes… Aucun nom de client ni contenu confidentiel."/></label></fieldset>
 <button className="button" type="submit" disabled={busy}>{busy?'Enregistrement…':'Enregistrer le bilan'}</button>{vat&&totals.netMinutes!==null&&<button className="button secondary" type="button" disabled={busy} onClick={downloadResults}>Télécharger les mesures</button>}{message&&<p role="status">{message}</p>}</form>}
 </section>;
}
