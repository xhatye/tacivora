import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import {handleNetlifyRequest} from '../server/netlify-adapter.mjs';

test('Netlify API preserves authentication, origin protection and exact signed webhook bytes',async()=>{
 const keys=['STRIPE_MODE','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','STRIPE_PRICE_ESSENTIEL','STRIPE_PRICE_EQUIPE'];const before=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 Object.assign(process.env,{STRIPE_MODE:'test',STRIPE_SECRET_KEY:'rk_test_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',STRIPE_PRICE_ESSENTIEL:'price_fixture_149',STRIPE_PRICE_EQUIPE:'price_fixture_299'});
 const invoke=async(path,{method='GET',body='',headers={},base64=false}={})=>{const r=await handleNetlifyRequest(new Request('https://www.tacivora.com'+path,{method,headers,...(!['GET','HEAD'].includes(method)?{body:base64?Buffer.from(body):body}:{})}));return {statusCode:r.status,body:await r.text()}};
 try{
  assert.equal((await invoke('/api/data-agreement')).statusCode,401);
  assert.equal((await invoke('/api/data-agreement/accept',{method:'POST',body:'{}',headers:{'content-type':'application/json',origin:'https://foreign.example'}})).statusCode,403);
  assert.equal((await invoke('/api/internal/backup')).statusCode,401);
  const raw=JSON.stringify({id:'evt_fixture',type:'fixture.unhandled',livemode:false,data:{object:{}}}),stripe=new Stripe('rk_test_fixture');
  const signature=stripe.webhooks.generateTestHeaderString({payload:raw,secret:'whsec_fixture'});
  for(const base64 of [false,true]){
   const response=await invoke('/api/billing/webhook',{method:'POST',body:raw,base64,headers:{'content-type':'application/json','stripe-signature':signature}});
   assert.equal(response.statusCode,200);assert.deepEqual(JSON.parse(response.body),{ignored:true});
  }
  assert.equal((await invoke('/api/billing/webhook',{method:'POST',body:raw+' ',headers:{'content-type':'application/json','stripe-signature':signature}})).statusCode,400);
 }finally{for(const k of keys)if(before[k]===undefined)delete process.env[k];else process.env[k]=before[k]}
});
