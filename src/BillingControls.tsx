import {useEffect,useState} from 'react';
import {api} from './api';
import {Button} from './ui';
import {findOffer,type OfferId} from './commercial-offers';
import type {State} from './types';

type Billing={configured:boolean;mode:string;taxNotice:string|null;termsVersion:string;status:string;plan:string|null;packActive?:boolean;packExpiresAt?:string|null;cancelAtPeriodEnd:boolean;periodEnd:number|null;hasCustomer:boolean;riskReview:boolean;multipleSubscriptions:boolean;plans:Record<string,{name:string;amount:number;users:number;clients:number;campaigns:number|null;annualAmount?:number;oneTime?:boolean;days?:number}>};
const statuses:Record<string,string>={none:'Aucun abonnement',active:'Actif',trialing:'Période d’essai',past_due:'Paiement à régulariser',unpaid:'Paiement non abouti',canceled:'Résilié',incomplete:'Paiement en attente',incomplete_expired:'Paiement expiré',paused:'En pause'};
const checkoutStatuses=['none','canceled','incomplete_expired'];
export default function BillingControls({realDataAccess,selected,onboardingStep}:{realDataAccess:State['realDataAccess'];selected?:OfferId;onboardingStep?:number}){
 const params=new URLSearchParams(window.location.search);
 const canceled=params.get('paiement')==='annule';
 const [data,setData]=useState<Billing|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[accepted,setAccepted]=useState(false);
 const [interval,setInterval]=useState<'month'|'year'|''>(()=>{
  if(!canceled||selected==='pack')return 'month';
  const previous=params.get('periodicite');
  return previous==='an'?'year':previous==='mois'?'month':'';
 });
 const packReturned=selected==='pack'&&params.get('paiement')==='confirme';
 const returned=params.get('billing')==='returned'||packReturned;
 const load=()=>api<Billing>('/billing').then(setData);
 useEffect(()=>{
  let active=true,timer:number|undefined,attempts=0;
  async function check(){
   try{
    const result=await api<Billing>('/billing');
    if(!active)return;
    setData(result);
    if(returned&&(packReturned?!result.packActive:['none','incomplete'].includes(result.status))&&attempts++<5)timer=window.setTimeout(check,2000);
   }catch(error){if(active)setError((error as Error).message)}
  }
  void check();
  return()=>{active=false;window.clearTimeout(timer)};
 },[returned,packReturned]);
 async function redirect(path:string,body:unknown={}){setBusy(true);setError('');try{
  if(selected&&path==='/billing/checkout'&&onboardingStep&&onboardingStep<4)await api('/onboarding','PATCH',{step:4});
  const {url}=await api<{url:string}>(path,'POST',body);const target=new URL(url);if(target.protocol!=='https:'||!['checkout.stripe.com','billing.stripe.com'].includes(target.hostname))throw new Error('Le lien de paiement est invalide.');window.location.assign(target.href)
 }catch(e){setError((e as Error).message);setBusy(false)}}
 async function refresh(){setBusy(true);setError('');try{await api('/billing/refresh','POST',{});await load()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 const consent=<label className="billing-consent"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>Je souscris pour un usage professionnel et j’accepte les <a href="/conditions-vente" target="_blank" rel="noreferrer">conditions de vente</a> et le périmètre du service.</span></label>;
 const canCheckout=!!data&&checkoutStatuses.includes(data.status);
 const chosen=selected&&data?.plans[selected];
 const annualUnavailable=!!chosen&&!chosen.oneTime&&interval==='year'&&!chosen.annualAmount;
 const checkoutInterval=annualUnavailable?'':interval;
 const checkoutAmount=chosen&&checkoutInterval?(checkoutInterval==='year'?chosen.annualAmount:chosen.amount):undefined;
 if(selected==='pack'&&data?.packActive)return <section className="panel" aria-label="Pack passation actif">
  <h2>Pack passation actif</h2><p>Accès jusqu’au {data.packExpiresAt?new Date(data.packExpiresAt).toLocaleDateString('fr-FR'):'terme des 60 jours'}.</p>
  <a className="button" href="/espace">Ouvrir mon cabinet</a>
 </section>;
 if(selected&&(!data||canCheckout))return <section className="billing-controls" aria-label="Récapitulatif de l’abonnement">
  {!data&&!error&&<p role="status">Vérification de votre offre…</p>}
  {packReturned&&!data?.packActive&&!error&&<p role="status">En attente de la confirmation du paiement du Pack.</p>}
  {data&&!chosen&&<p role="status">Cette offre est momentanément indisponible.</p>}
  {data&&chosen&&<article className="panel purchase-summary">
   <div className="purchase-chosen"><h2>{findOffer(selected)?.title??chosen.name}</h2>{typeof checkoutAmount==='number'&&<p className="billing-price">{checkoutAmount/100} € HT <small>{chosen.oneTime?'· paiement unique':'/ '+(checkoutInterval==='year'?'an':'mois')+' par cabinet'}</small></p>}</div>
   <p>{chosen.users} utilisateurs actifs · {chosen.clients} dossiers actifs · {chosen.campaigns===null?'passations illimitées':chosen.campaigns+' '+(chosen.campaigns===1?'passation active':'passations actives')}</p>
   {data.mode==='test'&&<p className="billing-test">Environnement de test · aucun débit réel</p>}
   {data.taxNotice&&<p className="billing-note">{data.taxNotice}</p>}
   {realDataAccess==='preparing'&&<p className="billing-note">Les dossiers réels ne sont pas encore ouverts. Cet espace accepte actuellement les exemples fictifs uniquement.</p>}
   {canceled&&<p role="status">Le paiement a été interrompu. {annualUnavailable?'La facturation annuelle n’est plus disponible. Choisissez la périodicité avant de reprendre.':checkoutInterval?'Vous pouvez le reprendre ici.':'Choisissez la périodicité avant de reprendre.'}</p>}
   {data.configured&&!packReturned?<form onSubmit={event=>{event.preventDefault();if(!checkoutInterval)return;void redirect('/billing/checkout',{plan:selected,interval:checkoutInterval,acceptedTermsVersion:accepted?data.termsVersion:undefined})}}>
    {!chosen.oneTime&&(chosen.annualAmount||!checkoutInterval)&&<label>Périodicité<select value={checkoutInterval} onChange={event=>setInterval(event.target.value==='year'?'year':'month')}>{!checkoutInterval&&<option value="" disabled>Choisir une périodicité</option>}<option value="month">Mensuel</option>{chosen.annualAmount&&<option value="year">Annuel · 2 mois offerts</option>}</select></label>}<p>{chosen.oneTime?'Le Pack couvre une passation et '+chosen.days+' jours d’accès à compter du paiement.':'La première période est payable à la souscription. Vous pouvez résilier pour la fin de la période payée.'}</p>
    {data.mode==='live'&&<><a className="billing-stripe-badge" href="https://stripe.com/fr/payments/checkout" target="_blank" rel="noreferrer"><img src="/brand/providers/stripe-checkout.svg" alt="Paiement traité par Stripe" width={150} height={34}/></a>{consent}</>}
    <Button disabled={busy||!checkoutInterval||(data.mode==='live'&&!accepted)} type="submit">{busy?'Ouverture de Stripe…':data.mode==='test'?'Ouvrir le paiement de test':'Continuer vers le paiement Stripe'}</Button>
   </form>:!packReturned&&<p role="status">Le paiement est momentanément indisponible.</p>}
  </article>}
  {error&&<p role="alert" className="form-error">{error}</p>}
  {!data&&error&&<Button variant="secondary" onClick={()=>window.location.reload()}>Réessayer</Button>}
 </section>;
 return <section className="billing-controls" aria-label="Abonnement du cabinet">
  <div className="panel"><div className="billing-heading"><div><h3>Abonnement du cabinet</h3><p>{data?statuses[data.status]||'Vérification en cours':'Chargement de votre abonnement…'}</p></div>{data?.mode==='test'&&<span className="billing-test">Environnement de test · aucun débit réel</span>}</div>
   {data?.configured===false&&<p>La connexion Stripe est en cours de configuration. Les paiements seront disponibles ici une fois les vérifications terminées.</p>}
   {returned&&data&&['none','incomplete'].includes(data.status)&&<p role="status">Nous attendons la confirmation de Stripe. Vous pouvez actualiser le statut sans relancer le paiement.</p>}
   {data?.mode==='live'&&data.status==='active'&&['subscription-required','agreement-required'].includes(realDataAccess||'')&&<p>Pour créer des dossiers réels, faites accepter l’accord de traitement par un représentant du cabinet. <a href="/espace?agreement=1">Ouvrir l’accord du cabinet</a></p>}
   {data?.cancelAtPeriodEnd&&<p>Votre abonnement prendra fin à l’issue de la période en cours{data.periodEnd?' le '+new Date(data.periodEnd*1000).toLocaleDateString('fr-FR'):''}.</p>}
   {data?.riskReview&&<p role="status">Un paiement nécessite une vérification par l’administration dans Stripe.</p>}
   {data?.multipleSubscriptions&&<p role="alert">Plusieurs abonnements sont associés au cabinet. Vérifiez-les dans le portail de facturation.</p>}
   {data?.hasCustomer&&<div className="billing-actions"><Button disabled={busy||!data.configured} onClick={()=>void redirect('/billing/portal')}>Gérer l’abonnement et les factures</Button><Button variant="secondary" disabled={busy||!data.configured} onClick={()=>void refresh()}>Actualiser le statut</Button></div>}
  </div>
  {data?.mode==='live'&&canCheckout&&<div className="panel"><p>Abonnement mensuel renouvelé automatiquement, résiliable à la fin de la période payée. Pour utiliser des dossiers clients, acceptez l’accord de traitement du cabinet.</p>{consent}</div>}
  {data&&!selected&&<div className="billing-plans">{Object.entries(data.plans).map(([id,plan])=><article className="panel" key={id}><h3>{findOffer(id)?.title??plan.name}</h3><p className="billing-price">{plan.amount/100} € <small>{plan.oneTime?' · paiement unique':'/ mois'}</small></p><ul><li>{plan.users} utilisateurs actifs</li><li>{plan.clients} dossiers actifs</li><li>{plan.campaigns===null?'Passations illimitées':plan.campaigns+' '+(plan.campaigns===1?'passation active':'passations actives')}</li></ul>{data.plan===id&&<p>Votre offre actuelle</p>}{canCheckout?<a className="button" href={'/espace?billing=offers&offre='+id}>Choisir cette offre</a>:!plan.oneTime&&<Button variant="secondary" disabled={busy||!data.configured} onClick={()=>void redirect('/billing/portal')}>Gérer l’abonnement</Button>}</article>)}</div>}
  {data?.taxNotice&&<p className="billing-note">{data.taxNotice}</p>}
  {error&&<p role="alert" className="form-error">{error}</p>}
  <p className="billing-note">Le règlement et les coordonnées bancaires sont gérés sur la page sécurisée de Stripe. Le statut est confirmé côté serveur. Les règles d’accès aux données du cabinet restent applicables.</p>
 </section>
}
