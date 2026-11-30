import {useEffect,useState,type FormEvent} from 'react';
import {Download,FileCheck2} from 'lucide-react';
import {api} from './api';
import {Button} from './ui';
import type {State} from './types';
import {agreementReceiptHtml,type AgreementReceipt} from './agreement-receipt';
import './data-agreement.css';

type Profile={legalName:string;address:string;registration:string;representative:string;privacyEmail:string;scope:string};
type Agreement={version:number;profile:Profile;documentVersion:string;documentHash:string;acceptedAt:string;actor:{name:string;email:string}};
type Status={version:string;documentHash:string;documentPath:string;cabinetName:string;representative:string;privacyEmail:string;agreement:Agreement|null;current:boolean;realDataAllowed:boolean};
const initial:Profile={legalName:'',address:'',registration:'',representative:'',privacyEmail:'',scope:'Consignes de passation, interlocuteurs professionnels et actions à reprendre. Mode documentaire, sans IA ni connecteur externe pour les dossiers réels.'};
export default function DataAgreementControls({realDataAccess}:{realDataAccess?:State['realDataAccess']}={}){
 const [status,setStatus]=useState<Status|null>(null),[profile,setProfile]=useState<Profile>(initial),[accepted,setAccepted]=useState(false),[authorized,setAuthorized]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{let active=true;api<Status>('/data-agreement').then(s=>{if(!active)return;setStatus(s);setProfile(s.agreement?.profile||{...initial,legalName:s.cabinetName,representative:s.representative||'',privacyEmail:s.privacyEmail||''})}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 function change(key:keyof Profile,value:string){setProfile(p=>({...p,[key]:value}));setAccepted(false);setAuthorized(false);setMessage('')}
 async function submit(event:FormEvent){event.preventDefault();if(!status)return;setBusy(true);setError('');setMessage('');try{const result=await api<{agreement:Agreement}>('/data-agreement/accept','POST',{profile,accepted,authorized,documentVersion:status.version,documentHash:status.documentHash,expectedVersion:status.agreement?.version??null});setStatus({...status,agreement:result.agreement,current:true});setAccepted(false);setAuthorized(false);setMessage('Votre acceptation est enregistrée. Le reçu est disponible.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function download(){setBusy(true);setError('');try{const result=await api<{receipt:AgreementReceipt}>('/data-agreement/receipt');const url=URL.createObjectURL(new Blob([agreementReceiptHtml(result.receipt)],{type:'text/html;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='tacivora-accord-'+result.receipt.documentVersion+'.html';a.click();URL.revokeObjectURL(url)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 return <section className="data-agreement-controls">
 <div className="panel"><FileCheck2 size={24}/><h3>Accord de traitement de votre cabinet</h3><p>Renseignez votre organisation, consultez l’accord et confirmez votre habilitation à l’accepter. Aucun document à envoyer par e-mail et aucun abonnement créé ici.</p><p><a href="/accord-traitement" target="_blank" rel="noreferrer">Lire l’accord complet et ses prestataires</a> · <a href="/confidentialite" target="_blank" rel="noreferrer">Confidentialité</a></p>
 {status?.agreement&&<div className="agreement-status" role="status"><strong>{status.current?'Accord enregistré':'Nouvelle version à lire et accepter'}</strong><span>Version {status.agreement.documentVersion} · {new Date(status.agreement.acceptedAt).toLocaleString('fr-FR')} · {status.agreement.actor.name}</span><Button variant="secondary" disabled={busy} onClick={()=>void download()}><Download size={16}/>Télécharger le reçu et l’accord</Button></div>}
 <p className="agreement-notice">L’accord couvre le mode documentaire. Après l’acceptation, ouvrez votre cabinet pour voir les options disponibles.</p>{status?.current&&<a className="button secondary" href="/espace">Ouvrir le cabinet</a>}{realDataAccess==='subscription-required'&&<p><a href="/espace?billing=offers">Choisir un abonnement</a> pour utiliser Tacivora avec les dossiers de vos clients.</p>}</div>
 {status&&<form className="panel" onSubmit={event=>void submit(event)}><h3>Les informations de votre organisation</h3><div className="agreement-fields">
 <label>Nom légal du cabinet<input required maxLength={160} autoComplete="organization" value={profile.legalName} onChange={e=>change('legalName',e.target.value)}/></label>
 <label>SIREN ou SIRET (facultatif)<input inputMode="numeric" maxLength={20} value={profile.registration} onChange={e=>change('registration',e.target.value)}/></label>
 <label className="agreement-wide">Adresse professionnelle<input required maxLength={300} autoComplete="street-address" value={profile.address} onChange={e=>change('address',e.target.value)}/></label>
 <label>Représentant habilité<input required maxLength={120} autoComplete="name" value={profile.representative} onChange={e=>change('representative',e.target.value)}/></label>
 <label>Contact des données<input required type="email" maxLength={254} autoComplete="email" value={profile.privacyEmail} onChange={e=>change('privacyEmail',e.target.value)}/></label>
 <label className="agreement-wide">Périmètre de la passation<textarea required rows={3} maxLength={600} value={profile.scope} onChange={e=>change('scope',e.target.value)}/><small>Décrivez le type de travail, sans nom de client, donnée comptable ou document confidentiel.</small></label></div>
 <label className="agreement-check"><input type="checkbox" checked={authorized} onChange={e=>setAuthorized(e.target.checked)}/><span>Je suis habilité à engager cette organisation pour cet accord.</span></label>
 <label className="agreement-check"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>J’ai lu et j’accepte l’<a href="/accord-traitement" target="_blank" rel="noreferrer">accord de traitement version {status.version}</a>, ses prestataires, ses limites et les instructions ci-dessus.</span></label>
 <Button type="submit" disabled={busy||!accepted||!authorized}>{busy?'Enregistrement…':'Enregistrer mon acceptation'}</Button>
 <small className="agreement-footnote">L’identité du compte connecté, la date, la version, l’empreinte de l’accord et ces coordonnées sont conservées dans le reçu. Aucune signature électronique qualifiée n’est annoncée.</small>
 </form>}
 {message&&<p role="status" className="panel">{message}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
 </section>
}
