import {businessOffers,handoverPack} from '../shared/business-offers.mjs';
import {activePack,creditPack,packCreditEligible,packPayment} from './billing-pack.mjs';
import {PUBLIC_SUPPORT_EMAIL} from '../shared/public-capabilities.mjs';
import Stripe from 'stripe';
import express from 'express';
import {createHash} from 'node:crypto';
import {database,transaction,requireRole,fail,payload} from './cloud-store.mjs';

export const BILLING_EVENTS=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','invoice.paid','invoice.payment_failed','charge.dispute.created','charge.refunded','radar.early_fraud_warning.created'];
export const PLANS=Object.fromEntries(Object.entries(businessOffers).map(([id,offer])=>[id,{name:offer.publicName,amount:offer.monthly,users:offer.users,clients:offer.clients,campaigns:offer.campaigns}]));
export const TERMS_VERSION='2026-12-10';
export const VAT_NOTICE='TVA non applicable, article 293 B du CGI.';
const identifier=o=>typeof o==='string'?o:o?.id;
const recordId=tenant=>'billing:'+tenant;
const keyFor=(plan,interval='month')=>'STRIPE_PRICE_'+plan.toUpperCase()+(interval==='year'?'_ANNUAL':'');
const annualReady=(plan,env)=>env.TACIVORA_ANNUAL_BILLING==='true'&&!!env[keyFor(plan,'year')];
const packReady=env=>env.TACIVORA_PASSATION_PACK==='true'&&!!env.STRIPE_PRICE_PACK_PASSATION;
const expectedAmount=(plan,interval)=>interval==='year'?businessOffers[plan].annual:PLANS[plan].amount;
export function billingConfig(env=process.env){
 const mode=env.STRIPE_MODE||'test',live=mode==='live';
 const key=env.STRIPE_SECRET_KEY||'';
 const keyMatches=(live?/^[sr]k_live_/:/^[sr]k_test_/).test(key);
 const taxReady=(env.STRIPE_TAX_MODE==='automatic'&&env.STRIPE_TAX_REGISTRATION_VERIFIED==='true')||env.STRIPE_TAX_MODE==='not_required_confirmed';
 const ready=['test','live'].includes(mode)&&keyMatches&&!!env.STRIPE_WEBHOOK_SECRET&&!!env.STRIPE_PRICE_ESSENTIEL&&!!env.STRIPE_PRICE_EQUIPE&&(!live||(env.STRIPE_LIVE_READY==='true'&&taxReady));
 return {mode,live,ready};
}
export function subscriptionSummary(subscription,env=process.env){
 const items=subscription.items?.data||[];
 const item=items[0],price=item?.price;
 const interval=price?.recurring?.interval;
 const plan=['month','year'].includes(interval)&&identifier(price)?Object.keys(PLANS).find(p=>env[keyFor(p,interval)]===identifier(price)):null;
 const valid=items.length===1&&item.quantity===1&&plan&&price.currency==='eur'&&price.unit_amount===expectedAmount(plan,interval)&&price.recurring?.interval_count===1;
 return {subscriptionId:subscription.id,status:subscription.status,plan:valid?plan:null,interval:valid?interval:null,cancelAtPeriodEnd:subscription.cancel_at_period_end===true||!!subscription.cancel_at,periodEnd:subscription.cancel_at||item?.current_period_end||null,paidAccess:!!valid&&['active','trialing'].includes(subscription.status)};
}
export function createBilling({tenantWork,env=process.env,client,runTransaction=transaction,db=database,packAccessReady=async()=>!billingConfig(env).live}={}){
 let sdk=client;
 const stripe=()=>{if(!sdk)sdk=new Stripe(env.STRIPE_SECRET_KEY,{apiVersion:'2026-10-28.endive',timeout:15000,maxNetworkRetries:1});return sdk};
 const configured=()=>{if(!billingConfig(env).ready)fail('Les paiements ne sont pas encore disponibles.',503);return stripe()};
 const read=(store,tenant)=>store.get(recordId(tenant),'billing',tenant);
 async function save(store,tenant,previous,data){return previous?store.update(previous,previous.version,data):store.put('billing',tenant,null,data,recordId(tenant))}
 const origin=()=>new URL(env.APP_ORIGIN||'https://www.tacivora.com').origin;
 async function validatePrice(plan,interval){
  if(plan==='pack'){
   if(interval!=='month'||!packReady(env))fail('L’achat du Pack passation est momentanément indisponible.',503);
   const p=await stripe().prices.retrieve(env.STRIPE_PRICE_PACK_PASSATION);
   if(!p.active||p.livemode!==billingConfig(env).live||p.currency!=='eur'||p.unit_amount!==handoverPack.amount||p.type!=='one_time'||p.recurring)fail('Le tarif Stripe ne correspond pas au Pack passation.',503);
   return p.id;
  }
  if(!Object.hasOwn(PLANS,plan))fail('Offre inconnue.');
  if(!['month','year'].includes(interval))fail('Périodicité inconnue.');
  if(interval==='year'&&!annualReady(plan,env))fail('La facturation annuelle n’est pas encore ouverte.',503);
  const p=await stripe().prices.retrieve(env[keyFor(plan,interval)]);
  if(!p.active||p.livemode!==billingConfig(env).live||p.currency!=='eur'||p.unit_amount!==expectedAmount(plan,interval)||p.recurring?.interval!==interval||p.recurring?.interval_count!==1)fail('Le tarif Stripe ne correspond pas à cette offre.',503);
  return p.id;
 }
 async function sync(store,row){
  const all=await stripe().subscriptions.list({customer:row.customerId,status:'all',limit:100});
  if(all.has_more)fail('Vérification manuelle de l’abonnement nécessaire.',503);
  const summaries=all.data.map(s=>subscriptionSummary(s,env));
  const open=summaries.filter(s=>!['canceled','incomplete_expired'].includes(s.status));
  const chosen=open.find(s=>s.paidAccess)||open[0]||summaries[0];
  let pack=row.pack;
  const subscription=all.data.find(s=>s.id===chosen?.subscriptionId);
  if(chosen?.paidAccess&&!row.riskReview&&packCreditEligible(pack,subscription)){
   const creditId=await creditPack(stripe(),row.customerId,pack);
   pack={...pack,creditId,creditedSubscriptionId:subscription.id};
  }
  const next={...payload(row),...(pack?{pack}:{}),...(chosen||{status:'none',plan:null,paidAccess:false}),multipleSubscriptions:open.length>1,syncedAt:new Date().toISOString()};
  return save(store,row.tenant,row,next);
 }
 async function syncPack(store,row,event){
  const obj=event.data.object;
  if(!event.type.startsWith('checkout.session.')||obj.mode!=='payment'||row.checkoutKind!=='pack'||row.checkoutId!==obj.id)return row;
  if(event.type==='checkout.session.async_payment_failed')return save(store,row.tenant,row,{...payload(row),packFailedSessionId:obj.id});
  if(row.pack?.sessionId===obj.id||obj.payment_status!=='paid')return row;
  const session=await stripe().checkout.sessions.retrieve(obj.id,{expand:['payment_intent.latest_charge','line_items']});
  const pack=packPayment(session,{price:row.checkoutPrice,customer:row.customerId,live:billingConfig(env).live});
  if(!pack)fail('Paiement du Pack à vérifier.',409);
  return save(store,row.tenant,row,{...payload(row),pack});
 }
 async function processEvent(event){
  if(event.livemode!==billingConfig(env).live)fail('Environnement Stripe incorrect.',400);
  if(!BILLING_EVENTS.includes(event.type))return {ignored:true};
  const obj=event.data.object;
  let customer=identifier(obj.customer);
  let riskCharge;
  if(!customer&&['charge.dispute.created','radar.early_fraud_warning.created'].includes(event.type)){
   riskCharge=await stripe().charges.retrieve(identifier(obj.charge));customer=identifier(riskCharge.customer);
  }
  if(!customer)return {ignored:true};
  const match=(await db().query("select tenant from tacivora_private.records where kind='billing' and payload->>'customerId'=$1 and payload->>'mode'=$2",[customer,billingConfig(env).mode])).rows;
  if(!match.length)return {ignored:true};
  if(match.length!==1)fail('Association Stripe ambiguë.',503);
  const tenant=match[0].tenant;
  return runTransaction(async(connection,store)=>{
   await connection.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[tenant]);
   const receipt='stripe-event:'+event.id;
   if(await store.get(receipt,'billing_event',tenant))return {duplicate:true};
   let row=await read(store,tenant);
   if(!row||row.customerId!==customer)return {ignored:true};
   const risk=event.type.startsWith('charge.')||event.type.startsWith('radar.');
   if(risk){
    const intent=identifier((riskCharge??obj).payment_intent);
    const pack=row.pack;
    const revoked=pack?.paymentIntentId===intent&&['charge.refunded','charge.dispute.created'].includes(event.type);
    row=await save(store,tenant,row,{...payload(row),...(revoked?{pack:{...pack,status:'revoked'}}:{}),riskReview:true,riskEvent:event.type,riskEventAt:new Date().toISOString()});
   }else row=await syncPack(store,row,event);
   await sync(store,row);
   await store.put('billing_event',tenant,null,{type:event.type,processedAt:new Date().toISOString()},receipt);
   if(risk)console.error('TACIVORA_BILLING_RISK_REVIEW',event.id,event.type);
   return {received:true};
  });
 }
 function registerWebhook(app){
  // Must precede JSON parsing and browser-origin checks. Stripe authenticates by signature.
  app.post('/api/billing/webhook',express.raw({type:'application/json',limit:'512kb'}),async(req,res)=>{
   res.set('Cache-Control','no-store');
   if(!billingConfig(env).ready)return res.status(503).json({error:'Paiement non configuré.'});
   let event;
   try{event=await stripe().webhooks.constructEventAsync(req.body,req.headers['stripe-signature'],env.STRIPE_WEBHOOK_SECRET)}catch{return res.status(400).json({error:'Signature Stripe invalide.'})}
   try{return res.json(await processEvent(event))}catch{console.error('TACIVORA_BILLING_WEBHOOK_FAILED',event.id);return res.status(503).json({error:'Synchronisation différée. Stripe réessaiera.'})}
  });
 }
 function registerPublicOffers(app){
  app.get('/api/public/billing-offers',async(_req,res)=>{
   const ready=billingConfig(env).ready;
   res.set('Cache-Control','no-store').json({annual:ready&&Object.keys(PLANS).every(id=>annualReady(id,env)),pack:ready&&packReady(env)&&await packAccessReady()});
  });
 }
 function registerRoutes(app){
  app.get('/api/billing',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
   requireRole(user,['admin']);const saved=await read(store,user.tenant),config=billingConfig(env),row=saved?.mode===config.mode?saved:null;
   const plans=Object.fromEntries(Object.entries(PLANS).map(([id,plan])=>[id,{...plan,...(annualReady(id,env)?{annualAmount:businessOffers[id].annual}:{})}]));
   if(packReady(env)&&(activePack(row,config.mode)||await packAccessReady()))plans.pack={name:'Pack passation',amount:handoverPack.amount,users:5,clients:handoverPack.clients,campaigns:handoverPack.campaigns,oneTime:true,days:handoverPack.days};
   return {configured:config.ready,mode:config.mode,plans,packActive:activePack(row,config.mode),packExpiresAt:row?.pack?.expiresAt??null,interval:row?.interval??'month',termsVersion:TERMS_VERSION,taxNotice:env.STRIPE_TAX_MODE==='not_required_confirmed'?VAT_NOTICE:null,status:row?.status||'none',plan:row?.plan||null,cancelAtPeriodEnd:row?.cancelAtPeriodEnd||false,periodEnd:row?.periodEnd||null,riskReview:row?.riskReview||false,multipleSubscriptions:row?.multipleSubscriptions||false,hasCustomer:!!row?.customerId};
  })));
  app.post('/api/billing/checkout',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
   requireRole(user,['admin']);const s=configured(),plan=req.body.plan,interval=req.body.interval??'month',price=await validatePrice(plan,interval);
   if(billingConfig(env).live&&req.body.acceptedTermsVersion!==TERMS_VERSION)fail('Acceptez les conditions de vente avant de continuer.');
   if(plan==='pack'&&!await packAccessReady())fail('La mise en service des dossiers clients est momentanément indisponible.',503);
   let row=await read(store,user.tenant);
   if(row&&row.mode!==billingConfig(env).mode){
    if(row.mode!=='test'||!billingConfig(env).live)fail('Migration de facturation à vérifier.',409);
    const archiveId='billing-archive:'+user.tenant+':test';
    if(!await store.get(archiveId,'billing_archive',user.tenant))await store.put('billing_archive',user.tenant,null,{...payload(row),archivedAt:new Date().toISOString()},archiveId);
    const customer=await s.customers.create({},{idempotencyKey:'tacivora-customer-live-'+user.tenant});
    row=await save(store,user.tenant,row,{customerId:customer.id,mode:'live',status:'none'});
   }
   if(!row){
    const customer=await s.customers.create({},{idempotencyKey:'tacivora-customer-'+billingConfig(env).mode+'-'+user.tenant});
    row=await save(store,user.tenant,null,{customerId:customer.id,mode:billingConfig(env).mode,status:'none'});
   }
   row=await sync(store,row);
   if(plan==='pack'&&(activePack(row,billingConfig(env).mode)||row.riskReview))fail('Un Pack existe déjà ou doit être vérifié.',409);
   const invoiceFooter=env.STRIPE_TAX_MODE==='not_required_confirmed'?VAT_NOTICE:null;
   const sellerFooter='Tacivora — Marcus Bonnafis EI · SIREN 940355274 · SIRET 94035527400017 · 27 rue de la Paix, 95870 Bezons, France. Contact : '+PUBLIC_SUPPORT_EMAIL+'. '+(invoiceFooter||'')+' Aucun escompte pour paiement anticipé. Retard : taux de refinancement BCE + 10 points, au minimum 3 fois le taux légal ; indemnité forfaitaire de recouvrement : 40 €. Conditions : '+origin()+'/conditions-vente';
   if(billingConfig(env).live)await s.customers.update(row.customerId,{invoice_settings:{footer:sellerFooter}});
   if(!['none','canceled','incomplete_expired'].includes(row.status))fail('Un abonnement existe déjà. Utilisez la gestion de l’abonnement.',409);
   // A cabinet may have only one open Checkout. Switching offers invalidates the old link.
   if(row.checkoutId){
    const current=await s.checkout.sessions.retrieve(row.checkoutId,row.checkoutPrice?{}:{expand:['line_items']});
    if(current.status==='open'){
     const previousPrice=row.checkoutPrice||identifier(current.line_items?.data[0]?.price);
     if(current.url&&previousPrice===price)return {url:current.url};
     try{await s.checkout.sessions.expire(row.checkoutId)}catch(error){
      const latest=await s.checkout.sessions.retrieve(row.checkoutId);
      if(latest.status==='complete')fail('Le paiement est en cours de confirmation. Actualisez dans quelques instants.',409);
      if(latest.status!=='expired')throw error;
     }
    }
    const settledPack=row.checkoutKind==='pack'&&(row.pack?.sessionId===row.checkoutId||row.packFailedSessionId===row.checkoutId);
    if(current.status==='complete'&&!settledPack&&(!current.subscription||identifier(current.subscription)!==row.subscriptionId))fail('Le paiement est en cours de confirmation. Actualisez dans quelques instants.',409);
   }
   const attempt=createHash('sha256').update(row.customerId+':'+(row.checkoutId||'initial')).digest('hex');
   const packCheckout=plan==='pack';
   const notice=packCheckout?'Paiement unique pour 60 jours d’accès au Pack passation.':(interval==='year'?'Abonnement annuel':'Abonnement mensuel')+' renouvelé automatiquement, résiliable en fin de période depuis votre espace.';
   const session=await s.checkout.sessions.create({mode:packCheckout?'payment':'subscription',...(packCheckout?{invoice_creation:{enabled:true,invoice_data:{footer:sellerFooter}}}:{}),customer:row.customerId,line_items:[{price,quantity:1}],billing_address_collection:'required',customer_update:{address:'auto',name:'auto'},tax_id_collection:{enabled:true},locale:'fr',custom_text:{submit:{message:notice+' '+(invoiceFooter||'')+' Conditions : '+origin()+'/conditions-vente'}},...(env.STRIPE_TAX_MODE==='automatic'?{automatic_tax:{enabled:true}}:{}),success_url:origin()+(packCheckout?'/espace?billing=offers&offre=pack&paiement=confirme':'/espace?billing=returned'),cancel_url:origin()+'/espace?billing=offers&offre='+plan+'&paiement=annule',integration_identifier:'tacivora_'+Array.from(Buffer.from(attempt.slice(0,16),'hex'),b=>String.fromCharCode(97+b%26)).join('')},{idempotencyKey:'tacivora-checkout-'+user.tenant+'-'+attempt});
   await save(store,user.tenant,row,{...payload(row),checkoutId:session.id,checkoutPrice:price,checkoutKind:packCheckout?'pack':'subscription',...(billingConfig(env).live?{termsAcceptance:{version:TERMS_VERSION,acceptedAt:new Date().toISOString(),actorId:user.id}}:{})});
   return {url:session.url};
  })));
  app.post('/api/billing/portal',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
   requireRole(user,['admin']);const s=configured(),row=await read(store,user.tenant);if(!row?.customerId)fail('Aucun abonnement à gérer.',409);
   if(row.mode!==billingConfig(env).mode)fail('Environnement de facturation incorrect.',409);
   const session=await s.billingPortal.sessions.create({customer:row.customerId,return_url:origin()+'/espace?billing=managed',...(env.STRIPE_PORTAL_CONFIGURATION?{configuration:env.STRIPE_PORTAL_CONFIGURATION}:{})});return {url:session.url};
  })));
  app.post('/api/billing/refresh',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{requireRole(user,['admin']);configured();const row=await read(store,user.tenant);if(row){if(row.mode!==billingConfig(env).mode)fail('Environnement de facturation incorrect.',409);await sync(store,row)}return {ok:true}})));
 }
 async function ensureDeletable(store,user){
  let row=await read(store,user.tenant);if(!row?.customerId)return;
  const s=configured();if(row.mode!==billingConfig(env).mode)fail('Vérifiez la facturation avant de supprimer ce cabinet.',409);
  row=await sync(store,row);
  if(activePack(row,billingConfig(env).mode))fail('Le Pack passation est encore en cours pour ce cabinet.',409);
  if(!['none','canceled','incomplete_expired'].includes(row.status))fail('Résiliez votre abonnement et attendez sa fin avant de supprimer le cabinet.',409);
  if(row.checkoutId){const session=await s.checkout.sessions.retrieve(row.checkoutId);if(session.status==='open')await s.checkout.sessions.expire(row.checkoutId);if(session.status==='complete'&&row.status==='none'&&row.pack?.sessionId!==row.checkoutId&&row.packFailedSessionId!==row.checkoutId)fail('Un paiement est en cours de confirmation. Réessayez après sa vérification.',409)}
 }
 return {registerWebhook,registerPublicOffers,registerRoutes,processEvent,ensureDeletable};
}
