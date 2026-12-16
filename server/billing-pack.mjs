import {handoverPack} from '../shared/business-offers.mjs';

const dayMs=86_400_000;
const idOf=value=>typeof value==='string'?value:value?.id;

export function activePack(billing,mode,now=Date.now()){
 const pack=billing?.pack;
 return Boolean(billing?.mode===mode&&pack?.status==='paid'&&Date.parse(pack.expiresAt)>now);
}

export function packPayment(session,{price,customer,live}){
 const intent=session.payment_intent;
 const charge=intent?.latest_charge;
 const items=session.line_items?.data;
 if(session.mode!=='payment'||session.livemode!==live||idOf(session.customer)!==customer||
    session.status!=='complete'||session.payment_status!=='paid'||session.currency!=='eur'||
    session.amount_subtotal!==handoverPack.amount||items?.length!==1||items[0].quantity!==1||
    idOf(items[0].price)!==price||intent?.status!=='succeeded'||typeof intent.id!=='string'||
    charge?.paid!==true||charge.refunded||charge.disputed||charge.amount_refunded>0||!Number.isInteger(charge.created))return null;
 const start=charge.created*1000;
 return {status:'paid',sessionId:session.id,paymentIntentId:intent.id,
  paidAt:new Date(start).toISOString(),expiresAt:new Date(start+handoverPack.days*dayMs).toISOString()};
}

export function packCreditEligible(pack,subscription,now=Date.now()){
 const started=subscription?.created*1000;
 return pack?.status==='paid'&&!pack.creditId&&subscription?.status==='active'&&
  started>=Date.parse(pack.paidAt)&&started<Date.parse(pack.paidAt)+handoverPack.subscriptionCreditDays*dayMs&&started<=now;
}

export async function creditPack(stripe,customer,pack){
 // Stripe can retain a successful adjustment when our database transaction must retry.
 const entries=stripe.customers.listBalanceTransactions(customer,{limit:100});
 for await(const entry of entries){
  if(entry.metadata?.tacivora_pack_payment===pack.paymentIntentId)return entry.id;
 }
 const value=await stripe.customers.createBalanceTransaction(customer,{
  amount:-handoverPack.amount,currency:'eur',description:'Crédit Tacivora Pack passation',
  metadata:{tacivora_pack_payment:pack.paymentIntentId},
 },{idempotencyKey:'tacivora-pack-credit-'+pack.paymentIntentId});
 return value.id;
}
