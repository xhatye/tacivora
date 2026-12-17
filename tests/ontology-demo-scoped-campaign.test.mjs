import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoReferenceDocuments} from '../src/demo-documents.ts';
import {registerPublicAi} from '../server/public-ai.mjs';
import {interpretOntology} from '../server/ontology-model.mjs';
import {applyOntologyRun,ontologyInput,ontologySnapshot,saveOntologyRun,validateOntologyResult} from '../shared/handover-ontology.mjs';

const seed=JSON.parse(readFileSync(new URL('../src/demo-seed.json',import.meta.url),'utf8'));
const clientId='client-atelier',campaignId='campaign-main',opt={scope:clientId,projectSharedCampaigns:true};
const lea=seed.users.find(user=>user.id==='user-lea');
const thomas=seed.users.find(user=>user.id==='user-thomas');
const camille=seed.users.find(user=>user.id==='user-camille');
const card=seed.cards.find(row=>row.client===clientId&&row.title==='Collecte des justificatifs'&&row.status==='published'&&!row.invalidated);
const ref={id:card.id,version:card.version,quote:'Les justificatifs en attente sont centralisés dans le dossier partagé « Atelier Lumière / Pièces à recevoir ».'};
const question='Pour Atelier Lumière, pars de la fiche « Collecte des justificatifs ». Propose trois changements : une tâche pour Thomas Bernard dans la « Passation portefeuille de Camille » pour vérifier les pièces en attente, une consigne en brouillon sur leur suivi et un point ouvert pour confirmer avec Julie quelles pièces manquent. Cite la fiche. Ne crée pas de nouvelle passation, n’invente pas d’échéance.';
const actions=[
 {type:'create_task',clientId,title:'Vérifier la liste de suivi et les pièces reçues',ownerId:thomas.id,campaignId:'@new',evidence:[ref]},
 {type:'create_instruction',clientId,title:'Suivre les pièces en attente',category:'cycle',content:'Vérifier la liste de suivi et le dossier partagé Atelier Lumière / Pièces à recevoir avant de relancer Julie.',evidence:[ref]},
 {type:'create_point',clientId,title:'Confirmer avec Julie quelles pièces manquent',ownerId:thomas.id,evidence:[ref]},
];
const answer=(actions,questions=[])=>({answer:'Les justificatifs sont centralisés dans le dossier partagé.',questions,references:[ref],actions});

function demoStore(){
 const records=structuredClone(seed),writes=[];
 records.sources.push(...structuredClone(demoReferenceDocuments));
 const store={
  list:async(kind,tenant)=>(records[kind]??[]).filter(row=>row.tenant===tenant),
  get:async(id,kind,tenant)=>(records[kind]??[]).find(row=>row.id===id&&row.tenant===tenant)??null,
  portfolioMembers:async tenant=>records.users.filter(user=>user.tenant===tenant&&user.active),
  member:async(id,tenant)=>records.users.find(user=>user.id===id&&user.tenant===tenant&&user.active)??null,
  put(kind,tenant,client,value,id=crypto.randomUUID()){
   const row={...value,id,tenant,client,version:1};
   (records[kind]??=[]).push(row);writes.push({op:'put',kind,client,id});return row;
  },
  update(row,version,value){
   assert.equal(row.version,version);writes.push({op:'update',client:row.client,id:row.id});
   return Object.assign(row,value,{version:version+1});
  },
  audit:async()=>{},
 };
 return {store,writes,records};
}
function mockModel(candidates,calls){
 let index=0;
 return request=>interpretOntology(request,async step=>{
  calls.push(JSON.parse(step.prompt));
  if(calls.length===1)return {output:{readIds:[card.id]}};
  assert.ok(index<candidates.length,'Appel au modèle supplémentaire imprévu');
  return {output:candidates[index++]};
 });
}

test('public scoped compact route resolves existing handover despite @new, then explicit local apply stays scoped',async t=>{
 const env=Object.fromEntries(['TACIVORA_HOSTING_PROVIDER','TACIVORA_WORKERS_AI_URL'].map(key=>[key,process.env[key]]));
 t.after(()=>{for(const [key,value] of Object.entries(env))if(value===undefined)delete process.env[key];else process.env[key]=value;});
 process.env.TACIVORA_HOSTING_PROVIDER='supabase';
 process.env.TACIVORA_WORKERS_AI_URL='https://invalid.example/inference';
 const routes=new Map(),calls=[],reserved=[];
 registerPublicAi({get(){},post:(path,handler)=>routes.set(path,handler)}, {
  available:()=>true,reserveQuota:async(_ip,quota)=>{reserved.push(quota)},ontologyModel:mockModel([answer(actions)],calls),
 });
 let response;
 await routes.get('/api/public/demo-ontology-chat')({body:{persona:lea.id,scope:clientId,question},headers:{},socket:{}},{json:value=>{response=value}});
 assert.deepEqual(reserved,['dossier']);
 assert.equal(calls.length,2);
 assert.deepEqual(response.actions.map(a=>[a.type,a.clientId,a.campaignId,a.due]),[
  ['create_task',clientId,campaignId,null],['create_instruction',clientId,null,null],['create_point',clientId,null,null],
 ]);
 const providerGraph=calls[1].graph;
 const selectedHandover=providerGraph.openHandovers.find(row=>row.campaignId===campaignId);
 assert.deepEqual(selectedHandover.clientIds,[clientId]);
 assert.doesNotMatch(JSON.stringify(providerGraph),/client-maison|client-studio|Maison Rivage|Studio Boréal/);
 const {store,writes,records}=demoStore(),before=structuredClone(records.campaigns);
 const input=ontologyInput({scope:clientId,question}),snapshot=await ontologySnapshot(store,lea,opt);
 const checked=validateOntologyResult(response,snapshot,input);
 assert.deepEqual(writes,[]);
 const run=await saveOntologyRun(store,lea,snapshot,input,checked);
 assert.deepEqual(writes.map(r=>r.kind),['ontology-runs']);
 const fresh=await ontologySnapshot(store,lea,opt);
 const applied=await applyOntologyRun(store,lea,run.id,fresh);
 assert.deepEqual(applied.objects.map(row=>row.clientId),[clientId,clientId,clientId]);
 assert.deepEqual(records.campaigns,before);
 assert.equal(records.tasks.find(row=>row.id===applied.objects[0].id).campaignId,campaignId);
 assert.equal(records.cards.find(row=>row.id===applied.objects[1].id).status,'draft');
 assert.equal(records.points.find(row=>row.id===applied.objects[2].id).status,'open');
 assert.ok(writes.every(row=>row.client===null||row.client===clientId));
 const count=writes.length;
 assert.deepEqual(await applyOntologyRun(store,lea,run.id,await ontologySnapshot(store,lea,opt)),applied);
 assert.equal(writes.length,count);
});

test('requires every client ACL and feature approval and does not change default or cabinet projection',async()=>{
 const {store}=demoStore(),handover=snap=>snap.objects.find(o=>o.kind==='handover'&&o.id===campaignId);
 assert.deepEqual(handover(await ontologySnapshot(store,lea,{projectSharedCampaigns:true})).clientIds,['client-atelier','client-maison','client-studio']);
 assert.equal(handover(await ontologySnapshot(store,lea,{scope:clientId})),undefined);
 assert.equal(handover(await ontologySnapshot(store,{...lea,demo:false},opt)),undefined);
 assert.equal(handover(await ontologySnapshot(store,{...lea,active:false},opt)),undefined);
 assert.equal(handover(await ontologySnapshot(store,{...camille,access:[clientId,'client-studio']},opt)),undefined);
 assert.equal(handover(await ontologySnapshot(store,lea,{...opt,allowClient:async c=>c.id!=='client-maison'})),undefined);
 assert.equal(handover(await ontologySnapshot(store,lea,{...opt,allowClient:async c=>{
  if(c.id==='client-maison')throw Object.assign(Error('forbidden'),{status:403});return true;
 }})),undefined);
 assert.deepEqual(handover(await ontologySnapshot(store,thomas,opt)).clientIds,[clientId]);
 const readerSnap=await ontologySnapshot(store,thomas,opt);
 assert.throws(()=>validateOntologyResult(answer([{...actions[0],campaignId}]),readerSnap,ontologyInput({scope:clientId,question})),{status:403});
});

test('wrong authorized campaign ID is not rewritten; ambiguity asks without offering a save',async()=>{
 const {store,records,writes}=demoStore(),calls=[];
 records.campaigns.push({...records.campaigns[0],id:'other-visible',name:'Autre passation',clientIds:[clientId]});
 const input=ontologyInput({scope:clientId,question});
 let snapshot=await ontologySnapshot(store,lea,opt);
 let reply=await mockModel([answer([{...actions[0],campaignId:'other-visible'},...actions.slice(1)]),answer(actions)],calls)({snapshot,input,demo:true});
 assert.equal(calls.length,3);
 assert.match(calls[2].validationError,/une autre passation/);
 assert.equal(reply.actions[0].campaignId,campaignId);
 records.campaigns.at(-1).name=records.campaigns[0].name;
 snapshot=await ontologySnapshot(store,lea,opt);
 calls.length=0;
 reply=await mockModel([answer([{...actions[0],campaignId:null},...actions.slice(1)]),answer([],['Quelle passation souhaitez-vous utiliser ?'])],calls)({snapshot,input,demo:true});
 assert.equal(calls.length,3);
 assert.match(calls[2].validationError,/ambiguë ou indisponible/);
 assert.deepEqual(reply.actions,[]);
 assert.deepEqual(writes,[]);
});

test('a sibling ACL revocation invalidates the previously scoped proposal before any business write',async()=>{
 const {store,writes,records}=demoStore(),input=ontologyInput({scope:clientId,question});
 const actor=records.users.find(user=>user.id===camille.id);
 const initial=await ontologySnapshot(store,actor,opt);
 const submitted=validateOntologyResult(answer([{...actions[0],campaignId}]),initial,input);
 const run=await saveOntologyRun(store,actor,initial,input,submitted);
 actor.access=actor.access.filter(id=>id!=='client-maison');
 const refreshed=await ontologySnapshot(store,actor,opt);
 assert.ok(!refreshed.objects.some(o=>o.id===campaignId));
 await assert.rejects(applyOntologyRun(store,actor,run.id,refreshed),{status:409});
 assert.deepEqual(writes.map(w=>w.kind),['ontology-runs']);
});
