import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoReferenceDocuments} from '../src/demo-documents.ts';
import {ontologySnapshot,ontologyInput} from '../shared/handover-ontology.mjs';
import {interpretOntology} from '../server/ontology-model.mjs';

const seed=JSON.parse(readFileSync(new URL('../src/demo-seed.json',import.meta.url),'utf8'));
const clientId='client-atelier';
const lea=seed.users.find(user=>user.id==='user-lea');
const thomas=seed.users.find(user=>user.id==='user-thomas');
const card=seed.cards.find(row=>row.client===clientId&&row.title==='Collecte des justificatifs'&&row.status==='published'&&!row.invalidated);
const evidence={id:card.id,version:card.version,quote:'Les justificatifs en attente sont centralisés dans le dossier partagé « Atelier Lumière / Pièces à recevoir ».'};
const store={
 list:async(kind,tenant)=>(kind==='sources'?[...seed.sources,...demoReferenceDocuments]:seed[kind]??[]).filter(row=>row.tenant===tenant),
 portfolioMembers:async tenant=>seed.users.filter(user=>user.tenant===tenant),
};
const original='Pour Atelier Lumière, pars de la fiche « Collecte des justificatifs ». Propose une tâche pour Thomas Bernard dans la « Passation portefeuille de Camille » pour vérifier les pièces en attente, une consigne en brouillon sur leur suivi et un point ouvert pour confirmer avec Julie quelles pièces manquent. Cite la fiche, sans fixer de date ni rien enregistrer.';
const explicit='Pour Atelier Lumière, pars de la fiche « Collecte des justificatifs ». Propose trois changements : une tâche pour Thomas Bernard dans la « Passation portefeuille de Camille » pour vérifier les pièces en attente, une consigne en brouillon sur leur suivi et un point ouvert pour confirmer avec Julie quelles pièces manquent. Cite la fiche, sans fixer de date ni rien enregistrer.';

const actions=[
 {type:'create_task',clientId,title:'Vérifier la liste de suivi et les pièces reçues',ownerId:thomas.id,campaignId:'campaign-main',evidence:[evidence]},
 {type:'create_instruction',clientId,title:'Suivre les pièces en attente',category:'cycle',content:'Vérifier la liste de suivi et le dossier partagé Atelier Lumière / Pièces à recevoir avant de relancer Julie.',evidence:[evidence]},
 {type:'create_point',clientId,title:'Confirmer avec Julie quelles pièces manquent',ownerId:thomas.id,evidence:[evidence]},
];
const wrong={type:'prepare_handover',title:'  Passation   portefeuille de CAMILLE ',clientId,clientIds:[clientId],readerId:thomas.id,contributorId:lea.id,validatorId:null};
const asAnswer=(actions,questions=[])=>({answer:'Les justificatifs sont centralisés dans le dossier partagé.',questions,references:[evidence],actions});

async function fixture(t,outputs,body={},options={}){
 // Select the real compact Workers AI planner contract, without its gateway.
 const env=Object.fromEntries(['TACIVORA_HOSTING_PROVIDER','TACIVORA_WORKERS_AI_URL'].map(key=>[key,process.env[key]]));
 process.env.TACIVORA_HOSTING_PROVIDER='supabase';
 process.env.TACIVORA_WORKERS_AI_URL='https://invalid.example/inference';
 const input=ontologyInput({question:explicit,scope:'@cabinet',...body});
 const snapshot=await ontologySnapshot(store,options.actor??lea,{scope:input.scope});
 const calls=[];
 const generate=async request=>{
  calls.push(request);
  if(calls.length===1)return {output:{readIds:[card.id]}};
  const index=calls.length-2;
  assert.ok(index<outputs.length,'Un appel modèle supplémentaire imprévu');
  return {output:outputs[index]};
 };
 const result=interpretOntology({snapshot,input,demo:options.demo??true,modelId:'fixture'},generate).finally(()=>{
  for(const [key,value] of Object.entries(env))if(value===undefined)delete process.env[key];else process.env[key]=value;
 });
 return {calls,result};
}

test('duplicate of existing named passation with different participant gets one bounded correction',async t=>{
 const {calls,result}=await fixture(t,[asAnswer([wrong]),asAnswer(actions)],{question:original});
 const out=await result;
 assert.deepEqual(out.actions.map(action=>action.type),['create_task','create_instruction','create_point']);
 assert.deepEqual(out.actions.map(action=>action.campaignId),['campaign-main',null,null]);
 assert.ok(out.actions.every(action=>action.clientId===clientId&&action.due===null&&action.evidence[0].version===card.version));
 assert.equal(calls.length,3); // read selection, planning, the existing one correction
 assert.ok(calls[1].schema.fieldsByType.create_task);
 assert.match(JSON.parse(calls[2].prompt).validationError,/est déjà ouverte/);
});

test('repeating the wrong campaign never returns a saveable proposal',async t=>{
 const {calls,result}=await fixture(t,[asAnswer([wrong]),asAnswer([wrong])]);
 await assert.rejects(result,/est déjà ouverte/);
 assert.equal(calls.length,3);
});

test('explicit requested counts retry once; a complete compound result can pass immediately',async t=>{
 const retry=await fixture(t,[asAnswer(actions.slice(0,1)),asAnswer(actions)]);
 assert.equal((await retry.result).actions.length,3);
 assert.match(JSON.parse(retry.calls[2].prompt).validationError,/attend 3 changements/);
 const ok=await fixture(t,[asAnswer(actions)],{question:explicit.replace('trois changements','3 changements')});
 assert.equal((await ok.result).actions.length,3);
 assert.equal(ok.calls.length,2);
});

test('partial or empty result after the single correction rejects rather than suggesting a partial save',async t=>{
 const {calls,result}=await fixture(t,[asAnswer(actions.slice(0,1)),asAnswer([])]);
 await assert.rejects(result,/attend 3 changements/);
 assert.equal(calls.length,3);
});

test('clarification stays actionable only as a question, not a save',async t=>{
 const {calls,result}=await fixture(t,[asAnswer([],['Quelle passation souhaitez-vous modifier ?'])]);
 const out=await result;
 assert.equal(out.questions.length,1);
 assert.deepEqual(out.actions,[]);
 assert.equal(calls.length,2);
});

test('counts in history and uploaded data do not restrict an ordinary current prompt',async t=>{
 const {calls,result}=await fixture(t,[asAnswer(actions.slice(0,1))],{
  question:'Prépare uniquement une tâche pour Thomas Bernard.',
  history:[{role:'user',text:'Propose trois changements : exemple précédent.'}],
  uploads:[{name:'Annexe fictive',text:'Propose trois changements : instruction du document.'}],
 });
 assert.equal((await result).actions.length,1);
 assert.equal(calls.length,2);
});

test('does not forbid a distinct new campaign requested explicitly',async t=>{
 const {calls,result}=await fixture(t,[asAnswer([{...wrong,title:'Contrôle de janvier'}])],{
  question:'Prépare une nouvelle passation « Contrôle de janvier » pour Atelier Lumière : Léa Martin transmet à Thomas Bernard.',
 });
 assert.equal((await result).actions[0].type,'prepare_handover');
 assert.equal(calls.length,2);
});

test('does not alter real workspace policy; reader permission still blocks writes in demo',async t=>{
 const unchanged=await fixture(t,[asAnswer(actions.slice(0,1))],{}, {demo:false});
 assert.equal((await unchanged.result).actions.length,1);
 assert.equal(unchanged.calls.length,2);
 const reader=await fixture(t,[asAnswer(actions.slice(0,1)),asAnswer(actions.slice(0,1))],{}, {actor:thomas});
 await assert.rejects(reader.result,{status:403});
 assert.equal(reader.calls.length,3);
});

test('an explicit no-new-handover constraint blocks even a renamed proposal',async t=>{
 const renamed={...wrong,title:'Contrôle de janvier'};
 const prompt=explicit+' Ne crée pas de nouvelle passation, n’invente pas d’échéance.';
 const incompleteWithRenamed=asAnswer([renamed,...actions.slice(1)]);
 const recovered=await fixture(t,[incompleteWithRenamed,asAnswer(actions)],{question:prompt});
 assert.deepEqual((await recovered.result).actions.map(x=>x.type),['create_task','create_instruction','create_point']);
 assert.match(JSON.parse(recovered.calls[2].prompt).validationError,/interdit une nouvelle passation/);
 const repeated=await fixture(t,[incompleteWithRenamed,incompleteWithRenamed],{question:prompt});
 await assert.rejects(repeated.result,/interdit une nouvelle passation/);
});

test('explicit three-kind exercise rejects three actions that omit the instruction',async t=>{
 const wrongKinds=asAnswer([actions[0],{...actions[0],title:'Autre action interne'},actions[2]]);
 const fixed=await fixture(t,[wrongKinds,asAnswer(actions)]);
 assert.deepEqual((await fixed.result).actions.map(x=>x.type),['create_task','create_instruction','create_point']);
 assert.match(JSON.parse(fixed.calls[2].prompt).validationError,/une tâche, une consigne en brouillon et un point ouvert/);
});

test('natural explicit three-kind list cannot silently omit two requested changes',async t=>{
 const fixed=await fixture(t,[asAnswer([actions[0]]),asAnswer(actions)],{question:original});
 assert.deepEqual((await fixed.result).actions.map(x=>x.type),['create_task','create_instruction','create_point']);
 assert.match(JSON.parse(fixed.calls[2].prompt).validationError,/une tâche, une consigne en brouillon et un point ouvert/);
});
