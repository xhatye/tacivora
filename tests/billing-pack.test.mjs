import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import Stripe from 'stripe';
import {createBilling} from '../server/billing.mjs';
import {planCapacity,assertCapacity,enforceRecordCapacity} from '../server/plan-limits.mjs';

test('Pack checkout, delayed payment, credit and revocation use the same cabinet',async()=>{
 const env={STRIPE_MODE:'test',STRIPE_SECRET_KEY:'sk_test_example',STRIPE_WEBHOOK_SECRET:'whsec_test',
  STRIPE_PRICE_ESSENTIEL:'price_month',STRIPE_PRICE_EQUIPE:'price_team',STRIPE_PRICE_PACK_PASSATION:'price_pack',
  STRIPE_PRICE_ESSENTIEL_ANNUAL:'price_year',STRIPE_PRICE_EQUIPE_ANNUAL:'price_team_year',
  TACIVORA_PASSATION_PACK:'true',TACIVORA_ANNUAL_BILLING:'true'};
 const records=new Map(),sessionRequests=[],credits=[];
 let packSession,subscription;
 const store={
  get:async id=>records.get(id),
  put:async(kind,tenant,client,data,id)=>{const row={...data,id,kind,tenant,version:1};records.set(id,row);return row},
  update:async(row,version,data)=>store.put(row.kind,row.tenant,null,data,row.id),
 };
 const db={query:async()=>({rows:[{tenant:'one'}]})};
 const stripe=new Stripe(env.STRIPE_SECRET_KEY);
 const client={webhooks:stripe.webhooks,
  customers:{create:async()=>({id:'cus_1'}),listBalanceTransactions:async function*(){yield* credits},
   createBalanceTransaction:async(_id,args)=>{const result={...args,id:'cbtxn_1'};credits.push(result);return result}},
  subscriptions:{list:async()=>({has_more:false,data:subscription?[subscription]:[]})},
  prices:{retrieve:async id=>({id,active:true,livemode:false,currency:'eur',unit_amount:id==='price_pack'?49000:149000,
   ...(id==='price_pack'?{type:'one_time'}:{recurring:{interval:'year',interval_count:1}})})},
  checkout:{sessions:{create:async args=>{sessionRequests.push(args);return {id:'cs_'+sessionRequests.length,url:'https://checkout.stripe.com/test'}},
   retrieve:async()=>packSession}},
 };
 const service=createBilling({env,client,db:()=>db,tenantWork:async(_id,fn)=>fn(db,store,{id:'owner',tenant:'one',role:'admin'}),runTransaction:async fn=>fn(db,store)});
 const app=express();service.registerWebhook(app);app.use(express.json());service.registerPublicOffers(app);service.registerRoutes(app);
 app.use((err,_req,res,_next)=>res.status(err.status||500).json({error:err.message}));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const url='http://127.0.0.1:'+server.address().port;
 const buy=(plan,interval)=>fetch(url+'/api/billing/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({plan,interval})});
 const event=async(id,type,object,tamper=false)=>{
  const raw=JSON.stringify({id,type,livemode:false,data:{object}});
  const signature=stripe.webhooks.generateTestHeaderString({payload:raw,secret:env.STRIPE_WEBHOOK_SECRET});
  const response=await fetch(url+'/api/billing/webhook',{method:'POST',headers:{'Content-Type':'application/json','stripe-signature':signature},body:tamper?raw+' ':raw});
  assert.equal(response.status,tamper?400:200);
  return response.json();
 };
 try{
  assert.deepEqual(await (await fetch(url+'/api/public/billing-offers')).json(),{annual:true,pack:true});
  assert.equal((await buy('pack','month')).status,200);
  assert.equal(sessionRequests[0].mode,'payment');
  assert.equal(sessionRequests[0].invoice_creation.enabled,true);
  const created=Math.floor(Date.now()/1000)-10;
  packSession={id:'cs_1',customer:'cus_1',status:'complete',payment_status:'unpaid',mode:'payment',livemode:false,currency:'eur',amount_subtotal:49000,
   line_items:{data:[{price:{id:'price_pack'},quantity:1}]}};
  await event('evt_unpaid','checkout.session.completed',packSession);
  assert.equal(records.get('billing:one').pack,undefined);
  packSession={...packSession,payment_status:'paid',payment_intent:{id:'pi_pack',status:'succeeded',latest_charge:{paid:true,created}}};
  await event('evt_paid','checkout.session.async_payment_succeeded',packSession,true);
  assert.equal(records.get('billing:one').pack,undefined);
  await event('evt_paid','checkout.session.async_payment_succeeded',packSession);
  assert.deepEqual(await event('evt_paid','checkout.session.async_payment_succeeded',packSession),{duplicate:true});
  assert.equal(records.get('billing:one').pack.status,'paid');
  const cap=planCapacity(records.get('billing:one'),env);
  assert.equal(cap.limits.clients,40);
  assert.throws(()=>assertCapacity(cap,'clients',40),{status:402});
  assert.equal((await buy('pack','month')).status,409);
  assert.equal((await buy('essentiel','year')).status,200);
  assert.equal(sessionRequests[1].mode,'subscription');
  assert.equal(sessionRequests[1].line_items[0].price,'price_year');
  subscription={id:'sub_1',created:created+1,status:'active',items:{data:[{quantity:1,price:{id:'price_year',currency:'eur',unit_amount:149000,recurring:{interval:'year',interval_count:1}}}]}};
  await event('evt_sub','invoice.paid',{customer:'cus_1'});
  await event('evt_sub_again','customer.subscription.updated',{customer:'cus_1'});
  assert.equal(credits.length,1);
  assert.equal(credits[0].amount,-49000);
  assert.equal(planCapacity(records.get('billing:one'),env).limits.clients,150);
  await event('evt_refund','charge.refunded',{customer:'cus_1',payment_intent:'pi_pack'});
  assert.equal(records.get('billing:one').pack.status,'revoked');
  assert.equal(credits.length,1);
 }finally{server.closeAllConnections();server.close()}
});

test('The Pack permits one creation over its lifetime and blocks expired work',async()=>{
 const env={STRIPE_MODE:'live',TACIVORA_PASSATION_PACK:'true'};
 const pack={status:'paid',sessionId:'cs_1',expiresAt:new Date(Date.now()+60_000).toISOString()};
 let marked=false;
 const db={query:async sql=>{
  if(sql.includes("kind='billing'"))return{rows:[{payload:{mode:'live',pack}}]};
  if(sql.startsWith('insert into')){const rowCount=+!marked;marked=true;return{rowCount}};
  return{rows:[]};
 }};
 await enforceRecordCapacity(db,'campaigns','cabinet',{status:'collecte'},null,env);
 await assert.rejects(enforceRecordCapacity(db,'campaigns','cabinet',{status:'collecte'},null,env),{status:402});
 pack.expiresAt=new Date(Date.now()-1000).toISOString();
 await assert.rejects(enforceRecordCapacity(db,'cards','cabinet',{},null,env),{status:402});
});
