import {useState} from 'react';
import {Sparkles} from 'lucide-react';
import PilotReadiness from './PilotReadiness';
import {Button} from './ui';
import type {State} from './types';
import realPolicy from '../shared/real-features-policy.json';

type Props={data:State;mutate:(path:string,method:string,body?:unknown,message?:string)=>Promise<unknown>};

function ModelSettings({ai,admin,mutate}:{ai:NonNullable<State['ai']>;admin:boolean;mutate:Props['mutate']}){
 const[model,setModel]=useState(ai.model),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function save(enabled:boolean){
  setBusy(true);
  setError('');
  try{await mutate('/ai/settings','PATCH',{enabled,model,processorAcknowledged:confirmed},enabled?'Configuration IA enregistrée.':'Préférence enregistrée en mode documentaire.')}
  catch(e){setError((e as Error).message)}
  finally{setBusy(false)}
 }
 return <section className="panel form-stack cabinet-ai-settings">
  <h3><Sparkles size={19} aria-hidden="true"/> Modèle du cabinet</h3>
  <p>Le modèle peut proposer des brouillons de fiches, suggérer des questions de relance et sélectionner des passages exacts dans les fiches validées.</p>
  <dl><div><dt>Mode actuel</dt><dd>{ai.enabled?(ai.realDataEnabled?'IA du cabinet':ai.trialEnabled?'Mes essais IA':'IA sur les dossiers d’essai'):'Recherche documentaire'}</dd></div><div><dt>Quota IA</dt><dd>{ai.dailyLimit} demandes par jour par cabinet</dd></div></dl>
  {admin?<label>Modèle pour les demandes écrites<select value={model} disabled={busy} onChange={event=>setModel(event.target.value)}>{ai.models.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
   :<p>Modèle choisi par l’administrateur · {ai.models.find(option=>option.id===ai.model)?.label}</p>}
  <p>{import.meta.env.VITE_TACIVORA_EDGE_URL ? "Cloudflare héberge Gemma pour le texte et Whisper pour la dictée." : "Les demandes IA utilisent le service configuré sur cet hébergement."} Les brouillons restent à relire avant publication.</p>
  {!ai.available&&<p role="status">Le choix peut être enregistré. Le service IA est désactivé sur cet hébergement.</p>}
  {admin&&<>
   {ai.available&&<label className="ac-ai-consent"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/><span>J’ai lu les informations de traitement. Les dossiers réels nécessitent l’autorisation du cabinet ci-dessous.</span></label>}
   <div className="modal-actions">
    {(!ai.enabled||model!==ai.model)&&<Button variant="secondary" onClick={()=>void save(ai.enabled)} disabled={busy||model===ai.model||(ai.enabled&&!confirmed)}>Enregistrer le modèle</Button>}
    {(ai.available||ai.enabled)&&<Button onClick={()=>void save(!ai.enabled)} disabled={busy||(!ai.enabled&&!confirmed)}>{ai.enabled?'Désactiver l’IA':'Activer l’IA'}</Button>}
   </div>
  </>}
  <a className="text-button" href="/confidentialite">Informations de confidentialité</a>
  {error&&<p className="form-error" role="alert">{error}</p>}
 </section>;
}

function RealTools({ai,mutate}: {ai:NonNullable<State['ai']>;mutate:Props['mutate']}){
 const [confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function save(enabled:boolean){setBusy(true);setError('');try{const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(realPolicy)));const policyHash=Array.from(new Uint8Array(digest),value=>value.toString(16).padStart(2,'0')).join('');await mutate('/settings/real-features','PATCH',{enabled,accepted:confirmed,authorized:confirmed,policyHash,policyVersion:realPolicy.version},enabled?'IA, dictée et connecteurs disponibles sur les dossiers réels.':'Outils des dossiers réels désactivés.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <section className="panel form-stack cabinet-real-tools" aria-label="Outils des dossiers réels"><h3>IA, dictée et connecteurs</h3>
  <p>{ai.realDataEnabled?'Disponibles sur les dossiers réels du cabinet.':'Les mêmes outils sont disponibles sur les dossiers d’essai et les dossiers réels autorisés.'}</p>
  {!ai.realDataEligible&&<p>Validez l’abonnement et l’accord du cabinet pour activer les outils sur ses dossiers réels.</p>}
  <details><summary>Annexe de traitement · {realPolicy.version}</summary>{realPolicy.paragraphs.map((text,index)=><p key={index}>{text}</p>)}{realPolicy.references.map(ref=><p key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.title}</a></p>)}</details>
  {!ai.realDataEnabled&&<label className="ac-ai-consent"><input type="checkbox" checked={confirmed} disabled={busy||!ai.realDataEligible} onChange={event=>setConfirmed(event.target.checked)}/><span>Je suis habilité à accepter cette annexe et j’autorise ces traitements pour le cabinet.</span></label>}
  <Button disabled={busy||(!ai.realDataEnabled&&(!confirmed||!ai.realDataEligible))} onClick={()=>void save(!ai.realDataEnabled)}>{ai.realDataEnabled?'Désactiver sur les dossiers réels':'Activer sur les dossiers réels'}</Button>
  {error&&<p role="alert" className="form-error">{error}</p>}
 </section>;
}

export default function AiControls({data,mutate}:Props){
 const admin=data.user.role==='admin';
 return <div className="security-grid">{data.ai&&<ModelSettings key={data.ai.model+':'+data.ai.enabled} ai={data.ai} admin={admin} mutate={mutate}/>}
 {admin&&data.ai&&!data.demo&&<RealTools key={String(data.ai.realDataEnabled)} ai={data.ai} mutate={mutate}/>}
 {admin&&<PilotReadiness/>}</div>;
}
