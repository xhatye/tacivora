import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretOntology } from '../server/ontology-model.mjs';
import { ontologyInput } from '../shared/handover-ontology.mjs';
import { callDirectGemini, directGeminiModels } from '../server/gemini-provider.mjs';

const modelId='fictional-model';
const client='client-demo-fictif';
const snapshot={actor:{id:'lecteur-fictif',role:'reader'},objects:[
 {id:client,name:'Dossier fictif',kind:'dossier'},
 {id:'doc-fictif', clientId:client, kind:'source',name:'Justificatif fictif',version:1},
],texts:{'doc-fictif':'Document entièrement fictif pour les tests.'},relations:[]};
const input=ontologyInput({question:'Comment reprendre le dossier fictif ?',scope:client});

function cloudflare(t){
 const keys={TACIVORA_HOSTING_PROVIDER:'supabase',
   TACIVORA_WORKERS_AI_URL:'https://tacivora-ai.fixture.workers.dev/inference',
   TACIVORA_GEMINI_RELAY_KEY:'test-placeholder-no-live-credentials'};
 const saved=Object.fromEntries(Object.keys(keys).map(k=>[k,process.env[k]]));
 Object.assign(process.env,keys);
 t.after(()=>{for(const k of Object.keys(keys)){
  if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];
 }});
}

test('demo plan has headroom beyond 40s and both steps share one 54s deadline',async t=>{
 cloudflare(t);
 let now=42_000;
 t.mock.method(Date,'now',()=>now);
 const read=[];
 const output=await interpretOntology({snapshot,input,modelId,demo:true},async args=>{
  read.push(args.timeoutMs);
  if(read.length===1){now+=5000;return {output:{readIds:[]}};}
  return {output:{answer:'Réponse fictive.',questions:[],actions:[],references:[]}};
 });
 assert.deepEqual(read,[21000,49000]);
 assert.equal(output.answer,'Réponse fictive.');
});

test('insufficient remaining time refuses a correction instead of launching another provider call',async t=>{
 cloudflare(t);
 let now=42_000;
 t.mock.method(Date,'now',()=>now);
 const read=[];
 await assert.rejects(interpretOntology({snapshot,input,modelId,demo:true},async args=>{
  read.push(args.timeoutMs);
  if(read.length===1){now+=4000;return {output:{readIds:[]}};}
  now+=43000;
  return {output:{answer:'',questions:[],actions:[],references:[]}};
 }),{name:'TimeoutError'});
 assert.deepEqual(read,[21000,50000]);
});

test('authenticated ontology never supplies the extended public-demo timeouts',async t=>{
 cloudflare(t);
 const timeouts=[];
 await interpretOntology({snapshot,input,modelId,demo:false},async args=>{
  timeouts.push(args.timeoutMs);
  if(timeouts.length===1)return {output:{readIds:[]}};
  return {output:{answer:'Réponse fictive.',questions:[],actions:[],references:[]}};
 });
 assert.deepEqual(timeouts,[undefined,undefined]);
});

test('relay timer accepts a capped trusted override, never transmits it, and retains existing defaults',async t=>{
 cloudflare(t);
 const observed=[];
 t.mock.method(AbortSignal,'timeout',ms=>{observed.push(ms);return new AbortController().signal});
 t.mock.method(globalThis,'fetch',async(url,request)=>{
  assert.equal(url,'https://tacivora-ai.fixture.workers.dev/inference');
  assert.equal(request.redirect,'error');
  assert.equal(Object.hasOwn(JSON.parse(request.body),'timeoutMs'),false);
  return new Response(JSON.stringify({output:{answer:'fictive'}}));
 });
 const fixture={system:'Préparation fictive',prompt:'Question fictive',schema:{type:'object'},
  modelId:directGeminiModels()[0].id};
 await callDirectGemini({...fixture,maxOutputTokens:3500});
 await callDirectGemini({...fixture,maxOutputTokens:400});
 await callDirectGemini({...fixture,maxOutputTokens:3500,timeoutMs:48000});
 await callDirectGemini({...fixture,maxOutputTokens:3500,timeoutMs:90000});
 await callDirectGemini({...fixture,maxOutputTokens:3500,timeoutMs:51000,audio:Buffer.from('fixture')});
 assert.deepEqual(observed,[40000,21000,48000,52000,21000]);
});

test('timed-out preparation does not try the provider again or synthesize an ungrounded reply',async t=>{
 cloudflare(t);
 let calls=0;
 const unavailable=new DOMException('Synthetic timeout','TimeoutError');
 await assert.rejects(interpretOntology({snapshot,input,modelId,demo:true},async args=>{
  calls++;
  if(calls===1)return {output:{readIds:[]}};
  throw unavailable;
 }),{name:'TimeoutError'});
 assert.equal(calls,2);
});
