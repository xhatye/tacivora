import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createBilling,TERMS_VERSION,VAT_NOTICE} from '../server/billing.mjs';
test('Live checkout requires terms, archives sandbox state and sets seller invoice information without adding tax',async()=>{
 const env={STRIPE_MODE:'live',STRIPE_SECRET_KEY:'rk_live_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',STRIPE_PRICE_ESSENTIEL:'price_149',STRIPE_PRICE_EQUIPE:'price_299',STRIPE_LIVE_READY:'true',STRIPE_TAX_MODE:'not_required_confirmed',APP_ORIGIN:'https://www.tacivora.com'};
 const rows=new Map([['billing:qa',{id:'billing:qa',kind:'billing',tenant:'qa',version:1,mode:'test',customerId:'cus_test',status:'active',paidAccess:true,plan:'equipe'}]]);
 let calls=0,footer='',args;
 const store={get:async(id,kind)=>rows.get(id)?.kind===kind?rows.get(id):null,put:async(kind,tenant,client,data,id)=>{const r={...data,id,kind,tenant,version:1};rows.set(id,r);return r},update:async(row,v,data)=>{const r={...data,id:row.id,kind:row.kind,tenant:row.tenant,version:v+1};rows.set(r.id,r);return r}};
 const client={prices:{retrieve:async id=>({id,active:true,livemode:true,currency:'eur',unit_amount:14900,recurring:{interval:'month',interval_count:1}})},customers:{create:async()=>{calls++;return {id:'cus_live'}},update:async(id,a)=>{assert.equal(id,'cus_live');footer=a.invoice_settings.footer}},subscriptions:{list:async()=>({data:[],has_more:false})},checkout:{sessions:{create:async a=>{args=a;return {id:'cs_live',url:'https://checkout.stripe.com/c/pay/fixture'}},retrieve:async()=>({status:'open',url:'https://checkout.stripe.com/c/pay/fixture'})}}};
 const billing=createBilling({env,client,tenantWork:async(id,fn)=>fn({},store,{id,tenant:'qa',role:'admin'})});
 const app=express();app.use(express.json());app.use((req,res,next)=>{req.accountId='owner';next()});billing.registerRoutes(app);app.use((err,req,res,next)=>res.status(err.status||500).json({error:err.message}));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port+'/api/billing';
 const checkout=body=>fetch(base+'/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 try{
  const initial=await (await fetch(base)).json();assert.equal(initial.mode,'live');assert.equal(initial.status,'none');assert.equal(initial.hasCustomer,false);
  assert.equal((await checkout({plan:'essentiel'})).status,400);assert.equal(calls,0);
  assert.equal((await checkout({plan:'essentiel',acceptedTermsVersion:TERMS_VERSION})).status,200);
  assert.equal(calls,1);assert.equal(rows.get('billing-archive:qa:test').customerId,'cus_test');assert.equal(rows.get('billing:qa').mode,'live');
  assert(footer.includes(VAT_NOTICE));assert(footer.includes('Marcus Bonnafis EI'));assert(footer.includes('940355274'));assert.equal(args.automatic_tax,undefined);assert.equal(args.locale,'fr');assert.equal(args.line_items[0].price,'price_149');
  assert.equal(rows.get('billing:qa').termsAcceptance.actorId,'owner');
  await checkout({plan:'essentiel',acceptedTermsVersion:TERMS_VERSION});assert.equal(calls,1);
 }finally{await new Promise(r=>server.close(r))}
});
