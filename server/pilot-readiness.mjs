import {timingSafeEqual} from 'node:crypto';
import {activePack} from './billing-pack.mjs';

export function monitorAuthorized(header,secret=process.env.TACIVORA_MONITOR_SECRET){
 if(!secret||secret.length<32)return false;
 const a=Buffer.from(header||''),b=Buffer.from('Bearer '+secret);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export function freshProof(date,days=30,now=Date.now()){
 const timestamp=Date.parse(date);return Number.isFinite(timestamp)&&timestamp<=now&&now-timestamp<=days*86400000;
}
export function readiness({env=process.env,backup={},operations={},agreement,activeAgreementHash,billing,tenant,now=Date.now()}={}){
 let domain=false;try{const u=new URL(env.APP_ORIGIN);domain=u.protocol==='https:'&&!/(^|\.)(vercel\.app|localhost)$/.test(u.hostname)&&!/^127\./.test(u.hostname)}catch{}
 const recent=freshProof(operations.checkedAt,30,now);
 const pilot=operations.pilot;
 const agreementAccepted=Boolean(activeAgreementHash&&agreement?.receiptId&&agreement.documentHash===activeAgreementHash);
 const pilotMatches=Boolean(tenant&&pilot?.tenant===tenant&&pilot.origin===env.APP_ORIGIN&&pilot.agreementReceiptId===agreement?.receiptId);
 const provider=env.VERCEL==='1'?'vercel':env.NETLIFY==='true'?'netlify':env.TACIVORA_HOSTING_PROVIDER;
 const hostingReady=Boolean(provider&&operations.hosting?.provider?.toLowerCase()===provider&&operations.hosting.origin===env.APP_ORIGIN&&operations.commercialUseAllowed===true&&recent);
 const launch=operations.documentaryLaunch;
 const standardLaunch=env.TACIVORA_DOCUMENTARY_LAUNCH==='true';
 const launchMatches=Boolean(standardLaunch&&provider&&launch?.provider===provider&&launch.origin===env.APP_ORIGIN&&activeAgreementHash&&launch.agreementHash===activeAgreementHash);
 const paid=env.STRIPE_MODE==='live'&&billing?.mode==='live'&&((billing.status==='active'&&billing.paidAccess===true&&['essentiel','equipe'].includes(billing.plan))||activePack(billing,'live',now));
 const checks=[
  {id:'domain',label:'Domaine personnel configuré',ready:domain,action:'Raccorder le domaine au site et définir son origine dans l’API.'},
  {id:'auth',label:'Clerk de production configuré',ready:env.CLERK_SECRET_KEY?.startsWith('sk_live_')===true&&env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_live_')===true,action:'Configurer les clés de production, puis vérifier inscription et récupération.'},
  {id:'backup',label:'Copie chiffrée récente',ready:backup.state==='verified'&&backup.temporaryRestoreVerified===true&&freshProof(backup.completedAt,2,now),action:'Contrôler une copie distante et sa restauration de moins de 48 heures.'},
  {id:'recovery',label:'Restauration du service et récupération de la clé',ready:operations.recovery?.verified===true&&freshProof(operations.recovery.checkedAt||operations.checkedAt,30,now)&&operations.keyRecovery?.verified===true&&freshProof(operations.keyRecovery.checkedAt||operations.checkedAt,30,now),action:'Vérifier la récupération de la clé et la restauration dans une cible isolée.'},
  {id:'alerts',label:'Alertes de panne et de sauvegarde',ready:operations.notifications?.runtimeIncidents===true&&freshProof(operations.notifications?.checkedAt||operations.checkedAt,30,now),action:'Activer un moniteur extérieur et vérifier la réception d’une alerte.'},
  {id:'hosting',label:'Hébergement adapté au pilote',ready:hostingReady,action:'Vérifier que l’hébergement de ce domaine autorise l’usage professionnel.'},
  {id:'contracts',label:'Accord du cabinet enregistré',ready:agreementAccepted,action:'Accepter la version en vigueur de l’accord de traitement dans les paramètres.'},
  {id:'providers',label:'Prestataires et conservation vérifiés',ready:standardLaunch?launchMatches&&launch.providersVerified===true:pilotMatches&&pilot.providersVerified===true&&freshProof(pilot.providersCheckedAt,30,now),action:'Vérifier les accords des prestataires et fixer les durées prévues dans l’accord.'},
  {id:'journey',label:'Parcours sur le domaine final',ready:standardLaunch?launchMatches&&launch.journeyVerified===true:pilotMatches&&pilot.journeyVerified===true&&freshProof(pilot.journeyCheckedAt,30,now),action:'Vérifier le parcours à deux comptes, la récupération et le retrait des accès.'},
  standardLaunch?{id:'payment',label:'Abonnement actif',ready:paid,action:'Souscrire une offre et attendre sa confirmation.'}:{id:'approval',label:'Mise en service du cabinet approuvée',ready:pilotMatches&&Boolean(tenant&&env.TACIVORA_REAL_PILOT_CABINET===tenant)&&freshProof(pilot.approvedAt,30,now),action:'Tacivora doit confirmer la mise en service pour ce cabinet et cet accord.'}
 ];
 const completed=checks.filter(c=>c.ready).length;
 const realDataAllowed=completed===checks.length;
 const serviceReady=standardLaunch&&checks.filter(c=>!['contracts','payment'].includes(c.id)).every(c=>c.ready);
 const access=realDataAllowed?'ready':!serviceReady?'preparing':!paid?'subscription-required':'agreement-required';
 return {checkedAt:new Date(now).toISOString(),realDataAllowed,access,checks,completed,total:checks.length,notice:realDataAllowed?'Ce cabinet peut créer des dossiers réels. Les outils IA et connectés nécessitent l’autorisation du cabinet.':'La création de dossiers réels reste fermée pour ce cabinet.'};
}
