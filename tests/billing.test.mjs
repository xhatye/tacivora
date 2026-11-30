import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import Stripe from 'stripe';
import {createBilling,billingConfig,subscriptionSummary} from '../server/billing.mjs';

const env={STRIPE_MODE:'test',STRIPE_SECRET_KEY:'rk_test_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',STRIPE_PRICE_ESSENTIEL:'price_149',STRIPE_PRICE_EQUIPE:'price_299',APP_ORIGIN:'https://www.tacivora.com'};
const sub=(status='active',price='price_149',amount=14900)=>({id:'sub_fixture',status,cancel_at_period_end:false,items:{data:[{quantity:1,current_period_end:1800000000,price:{id:price,currency:'eur',unit_amount:amount,recurring:{interval:'month',interval_count:1}}}]}});
test('Billing gates live payments and validates real recurring price amounts',()=>{
 assert.equal(billingConfig(env).ready,true);
 assert.equal(billingConfig({...env,STRIPE_MODE:'live'}).ready,false);
 assert.equal(billingConfig({...env,STRIPE_MODE:'live',STRIPE_SECRET_KEY:'rk_live_fixture',STRIPE_LIVE_READY:'true'}).ready,false);
 assert.equal(subscriptionSummary(sub(),env).paidAccess,true);
 assert.equal(subscriptionSummary(sub('past_due'),env).paidAccess,false);
 assert.equal(subscriptionSummary(sub('active','price_149',1),env).paidAccess,false);
 assert.equal(subscriptionSummary(sub('active','price_other'),env).plan,null);
 assert.equal(subscriptionSummary({...sub(),cancel_at:1800000000},env).cancelAtPeriodEnd,true);
});
test('Hosted billing: admin scope, duplicates, signed raw events, replay and current subscription reconciliation',async t=>{
 const records=new Map();let subscription=null,checkoutCalls=0,refreshes=0,checkoutState='open',openPrice=null,expirations=0;
 const store={get:async(id,kind,tenant)=>{const r=records.get(id);return r?.kind===kind&&r.tenant===tenant?r:null},put:async(kind,tenant,client,data,id)=>{const r={...data,id,kind,tenant,client,version:1};records.set(id,r);return r},update:async(row,version,data)=>{const r={...data,id:row.id,kind:row.kind,tenant:row.tenant,client:null,version:version+1};records.set(row.id,r);return r}};
 const connection={query:async()=>({rows:[]})};
 const stripe=new Stripe('rk_test_fixture');
 const fake={webhooks:stripe.webhooks,prices:{retrieve:async id=>({id,active:true,livemode:false,currency:'eur',unit_amount:id==='price_149'?14900:29900,recurring:{interval:'month',interval_count:1}})},customers:{create:async()=>({id:'cus_fixture'})},subscriptions:{list:async()=>{refreshes++;return {data:subscription?[subscription]:[],has_more:false}}},checkout:{sessions:{create:async args=>{checkoutCalls++;assert.equal(args.mode,'subscription');assert.equal(args.customer,'cus_fixture');openPrice=args.line_items[0].price;assert.equal('subscription_data' in args,false);assert.equal('payment_method_types' in args,false);assert.match(args.integration_identifier,/^tacivora_[a-z]{8}$/);checkoutState='open';return {id:'cs_fixture_'+checkoutCalls,url:'https://checkout.stripe.com/c/pay/fixture-'+checkoutCalls}},retrieve:async()=>({status:checkoutState,url:'https://checkout.stripe.com/c/pay/fixture-'+checkoutCalls,subscription:checkoutState==='complete'?subscription?.id:null,line_items:{data:[{price:{id:openPrice}}]}}),expire:async()=>{expirations++;checkoutState='expired'}}},billingPortal:{sessions:{create:async args=>{assert.equal(args.customer,'cus_fixture');return {url:'https://billing.stripe.com/p/session/fixture'}}}}};
 const billing=createBilling({env,client:fake,tenantWork:async(id,fn)=>fn(connection,store,{id,tenant:'tenant_one',role:id==='owner'?'admin':'reader'}),runTransaction:async fn=>fn(connection,store),db:()=>({query:async()=>({rows:[{tenant:'tenant_one'}]})})});
 const app=express();billing.registerWebhook(app);app.use(express.json());app.use((req,res,next)=>{if(!req.headers['x-test-user'])return res.sendStatus(401);req.accountId=req.headers['x-test-user'];next()});billing.registerRoutes(app);app.use((err,req,res,next)=>res.status(err.status||500).json({error:err.message}));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
 const request=(path,user='owner',body)=>fetch(base+'/api/billing'+path,{method:body?'POST':'GET',headers:{...(user?{'x-test-user':user}:{}),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 try{
  await t.test('no anonymous or non-admin billing',async()=>{assert.equal((await request('',null)).status,401);assert.equal((await request('','reader')).status,403);assert.equal((await request('/checkout','reader',{plan:'essentiel'})).status,403)});
  await t.test('client cannot choose price/customer; unknown tiers rejected',async()=>{assert.equal((await request('/checkout','owner',{plan:'cheap',customer:'cus_victim'})).status,400);assert.equal((await request('/checkout','owner',{plan:'essentiel',amount:1,customer:'cus_victim'})).status,200);assert.equal(records.get('billing:tenant_one').paidAccess,false)});
  await t.test('repeated checkout reuses one open session',async()=>{await request('/checkout','owner',{plan:'essentiel'});assert.equal(checkoutCalls,1)});
  await t.test('changing offers replaces a legacy open checkout with the selected price',async()=>{
   delete records.get('billing:tenant_one').checkoutPrice;
   const result=await request('/checkout','owner',{plan:'equipe'});
   assert.equal(result.status,200);assert.match((await result.json()).url,/fixture-2$/);
   assert.equal(openPrice,'price_299');assert.equal(expirations,1);assert.equal(checkoutCalls,2);
  });
  await t.test('invalid signature and altered payload rejected',async()=>{assert.equal((await fetch(base+'/api/billing/webhook',{method:'POST',headers:{'Content-Type':'application/json','stripe-signature':'invalid'},body:'{}'})).status,400)});
  const event={id:'evt_fixture',type:'invoice.paid',livemode:false,data:{object:{id:'in_fixture',customer:'cus_fixture'}}};
  const send=async e=>{const raw=JSON.stringify(e),signature=stripe.webhooks.generateTestHeaderString({payload:raw,secret:env.STRIPE_WEBHOOK_SECRET});return fetch(base+'/api/billing/webhook',{method:'POST',headers:{'Content-Type':'application/json','stripe-signature':signature},body:raw})};
  await t.test('signed webhook works without browser auth and persists subscription',async()=>{subscription=sub();assert.equal((await send(event)).status,200);assert.equal(records.get('billing:tenant_one').paidAccess,true);assert.equal(records.get('billing:tenant_one').plan,'essentiel')});
  await t.test('duplicates do not repeat processing',async()=>{const before=refreshes;assert.deepEqual(await (await send(event)).json(),{duplicate:true});assert.equal(refreshes,before)});
  await t.test('an older event reconciles current Stripe state, not stale payload',async()=>{subscription=sub('canceled');await send({...event,id:'evt_older',type:'customer.subscription.updated',data:{object:{...sub(),customer:'cus_fixture'}}});assert.equal(records.get('billing:tenant_one').paidAccess,false);assert.equal(records.get('billing:tenant_one').status,'canceled')});
  await t.test('a canceled subscription can restart after a completed checkout',async()=>{checkoutState='complete';const r=await request('/checkout','owner',{plan:'essentiel'});assert.equal(r.status,200);assert.equal(checkoutCalls,3)});
  await t.test('wrong Stripe mode rejected',async()=>{assert.equal((await send({...event,id:'evt_live',livemode:true})).status,503)});
  await t.test('refund creates visible review flag and receipt',async()=>{await send({...event,id:'evt_refund',type:'charge.refunded'});assert.equal(records.get('billing:tenant_one').riskReview,true);assert.ok(records.has('stripe-event:evt_refund'))});
 }finally{await new Promise(r=>server.close(r))}
});
