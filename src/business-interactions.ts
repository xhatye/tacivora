import {hostedApiRequest} from './hosted-api';

const audiencePreference='tacivora_audience_opt_out';
let installed=false;

export function installBusinessInteractions(){
 if(installed)return;
 installed=true;
 const channels=new Set(['linkedin','email','pennylane','ordre','directory','partner','organic']);
 const source=new URLSearchParams(location.search).get('utm_source')??'';
 const channel=channels.has(source)?source:'direct';
 const call=(path:string,method='GET',body?:unknown)=>{
  const {url,...options}=hostedApiRequest('/public/'+path);
  return fetch(url,{...options,method, ...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 };
 const config=call('business-config').then(r=>r.ok?r.json():null).catch(()=>null);
 const seen=new Set<string>();
 let localOptOut=false;
 try{localOptOut=localStorage.getItem(audiencePreference)==='1'}catch{}
 const browserOptOut=navigator.doNotTrack==='1'||Boolean((navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl);
 function showAudienceChoice(){
  const control=document.querySelector<HTMLButtonElement>('[data-audience-preference]');
  if(control){
   control.disabled=browserOptOut;
   const label=browserOptOut?'Mesure refusée par le navigateur':localOptOut?'Autoriser la mesure d’audience':'Refuser la mesure d’audience';
   if(control.textContent!==label)control.textContent=label;
  }
 }
 const track=async(event:string)=>{
  if(seen.has(event)||browserOptOut||localOptOut)return;
  seen.add(event);
  if((await config)?.analytics)await call('business-audience','POST',{event,channel}).catch(()=>{});
 };
 const path=location.pathname.replace(/\/$/,'');
 if(!['/espace','/compte','/demarrer','/inscription','/connexion','/invitation'].includes(path))void track('visit');
 if(path==='/demo'||path==='/decouvrir')void track('demo_started');
 document.addEventListener('tacivora:demo-finished',()=>void track('demo_finished'));
 document.addEventListener('click',event=>{const el=event.target;
  if(!(el instanceof Element))return;
  const preference=el.closest('[data-audience-preference]');
  if(preference){
   if(browserOptOut)return;
   localOptOut=!localOptOut;
   const message=document.querySelector('[data-audience-status]');
   try{
    if(localOptOut)localStorage.setItem(audiencePreference,'1');else localStorage.removeItem(audiencePreference);
    if(message)message.textContent=localOptOut?'Votre refus est enregistré sur cet appareil.':'Votre préférence a été retirée.';
   }catch{if(message)message.textContent='Votre choix s’applique à cette page.'}
   showAudienceChoice();
   return;
  }
  if(el.closest('[data-business-demo-finished]'))void track('demo_finished');
  const link=el.closest<HTMLAnchorElement>('a[href]');
  if(!link||channel==='direct')return;
  const destination=new URL(link.href,location.href);
  if(destination.origin===location.origin&&/^\/(?:demo|decouvrir|pilote|ressources)(?:\/|$)/.test(destination.pathname)&&!destination.searchParams.has('utm_source')){
   destination.searchParams.set('utm_source',channel);
   link.href=destination.href;
  }
 });
 function enhanceBooking(){void config.then(value=>{if(value?.booking)for(const link of document.querySelectorAll<HTMLAnchorElement>('[data-business-booking]')){
    if(link.href!==value.booking)link.href=value.booking;
    if(link.textContent!=='Réserver 20 minutes')link.textContent='Réserver 20 minutes';
 }})}
 function applyAvailability(){
  enhanceBooking();
  showAudienceChoice();
  void config.then(value=>{
   for(const form of document.querySelectorAll<HTMLFormElement>('[data-business-intake]')){
    if(value?.intake){
     const submit=form.querySelector<HTMLButtonElement>('button[type=submit]');
     if(submit&&!form.hasAttribute('data-business-ready')){
      form.setAttribute('data-business-ready','');
      submit.disabled=false;
     }
     continue;
    }
    form.hidden=true;
    form.style.display='none';
   }
   if(!value?.intake)for(const contact of document.querySelectorAll<HTMLElement>('[data-business-contact]'))contact.hidden=false;
  });
 }
 document.addEventListener('tacivora:business-page',applyAvailability);
 applyAvailability();
 document.addEventListener('submit',async event=>{
  const form=event.target;
  if(!(form instanceof HTMLFormElement)||!form.dataset.businessIntake)return;
  event.preventDefault();
  const status=form.querySelector<HTMLElement>('[data-business-status]'),button=form.querySelector<HTMLButtonElement>('button[type=submit]');
  if(!status||!button||button.disabled)return;
  const fields=Object.fromEntries(new FormData(form));
  form.dataset.requestId||=crypto.randomUUID();
  button.disabled=true;status.hidden=false;status.textContent='Envoi en cours…';
  try{
   const response=await call('business-intake/'+form.dataset.businessIntake,'POST',{...fields,id:form.dataset.requestId,channel});
   const result=await response.json().catch(()=>({}));
   if(!response.ok||!result.received)throw new Error(result.error||'Le formulaire est momentanément indisponible. Écrivez à contact@tacivora.com.');
   status.textContent=result.download?'Votre checklist est prête.':'Votre demande a bien été reçue.';
   const download=form.querySelector<HTMLAnchorElement>('[data-business-download]');
   if(download&&result.download==='/modeles/checklist-passation.csv'){download.hidden=false;download.click()}
   form.reset();delete form.dataset.requestId;
  }catch(error){status.textContent=error instanceof Error?error.message:'L’envoi n’a pas abouti. Réessayez.'}
  finally{button.disabled=false}
 });
}
