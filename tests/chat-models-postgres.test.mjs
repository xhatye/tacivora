import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {CloudStore,database} from '../server/cloud-store.mjs';
import {registerAiRoutes,aiState} from '../server/ai-routes.mjs';
import {REAL_FEATURES_HASH} from '../server/feature-access.mjs';

test('chat payant via PostgreSQL isolé, quota mensuel et révocation',{skip:!process.env.ISOLATED_TEST_DATABASE_URL||process.env.POSTGRES_URL!==process.env.ISOLATED_TEST_DATABASE_URL},async t=>{
 const id='gpt-5.6-terra',tenant=randomUUID(),user={id:randomUUID(),tenant,role:'admin',name:'QA',active:true};
 const before={...process.env},originalFetch=globalThis.fetch;
 Object.assign(process.env,{TACIVORA_HOSTING_PROVIDER:'supabase',TACIVORA_AI_ENABLED:'true',TACIVORA_GEMINI_RELAY_KEY:'dummy',
 TACIVORA_WORKERS_AI_URL:'https://tacivora-ai.example.workers.dev/inference',STRIPE_MODE:'test',TACIVORA_OPENAI_API_KEY:'fake',
 TACIVORA_CHAT_MODELS:JSON.stringify({OpenAI:{version:'test',policyUrl:'https://example.org/doc',plans:{equipe:{[id]:1}}}})});
 const pool=database(),db=await pool.connect(),store=new CloudStore(db);
 t.after(async()=>{globalThis.fetch=originalFetch;await db.query('rollback');db.release();await pool.end();for(const k of Object.keys(process.env))if(!(k in before))delete process.env[k];Object.assign(process.env,before)});
 await db.query('begin');
 await db.query("insert into tacivora_private.tenants (id,name) values($1,'QA')",[tenant]);
 await store.put('billing',tenant,null,{mode:'test',paidAccess:true,plan:'equipe',status:'active'},'billing:'+tenant);
 await store.put('ai-settings',tenant,null,{enabled:true,processor:'cloudflare-google'});
 await store.put('data-agreement',tenant,null,{receiptId:'test'},'data-agreement:'+tenant);
 await store.put('real-feature-consents',tenant,null,{processor:'cloudflare-google',enabled:true,policyHash:REAL_FEATURES_HASH,agreementReceiptId:'test'},'real-features:'+tenant);
 await store.put('clients',tenant,null,{name:'Atelier QA',dataScope:'real'});
 const routes={},app=Object.fromEntries(['get','post','patch','put','delete'].map(method=>[method,(path,handler)=>routes[method+path]=handler]));
 const realCabinetAllowed=async()=>true;
 registerAiRoutes(app,{tenantWork:(_,fn)=>fn(db,store,user),budgetNamespace:tenant,realCabinetAllowed});
 const call=async(path,body)=>{let response;await routes[path]({accountId:user.id,body},{json:x=>{response=x}});return response};
 const get=async()=>(await aiState(store,user,realCabinetAllowed)).chatModels[0];
 let calls=0;
 globalThis.fetch=async(url,init)=>{
  calls++;assert.equal(url,'https://api.openai.com/v1/chat/completions');
  const body=JSON.parse(init.body);assert.equal(body.model,id);
  assert.match(body.messages.at(-1).content,/Atelier QA/);
  return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({answer:'Bonjour',actions:[],references:[],questions:[]})}}]})};
 };
 const ask=()=>call('post/api/ontology/chat',{question:'Bonjour',modelId:id});
 const toggle=async enabled=>{const m=await get();return call('patch/api/settings/chat-model',{changes:[{modelId:id,binding:m.binding,enabled}],accepted:enabled,euOnly:false,revision:m.revision})};
 await assert.rejects(ask(),{status:403});assert.equal(calls,0);
 await toggle(true);assert.equal((await ask()).modelId,id);
 await assert.rejects(ask(),{status:429});assert.equal(calls,1);
 await toggle(false);await assert.rejects(ask(),{status:403});assert.equal(calls,1);
 assert.equal((await store.list('model-receipts',tenant)).length,2);
});
