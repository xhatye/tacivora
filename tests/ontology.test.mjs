import test from 'node:test';
import assert from 'node:assert/strict';
import {ontologySnapshot,ontologyInput,validateOntologyResult,saveOntologyRun,applyOntologyRun} from '../shared/handover-ontology.mjs';
import {interpretOntology} from '../server/ontology-model.mjs';
import {registerOntologyRoutes} from '../server/ontology-routes.mjs';
import express from 'express';
import {once} from 'node:events';

const user={id:'u',tenant:'t',role:'admin',name:'Léa',active:true,access:['a','b']};
function fixture(){
 let rows={clients:[{id:'a',tenant:'t',name:'Atelier Lumière',dataScope:'fictional'},{id:'b',tenant:'t',name:'Maison Rivage',dataScope:'real'},{id:'secret',tenant:'other',name:'Secret'}],
  sources:[{id:'s',tenant:'t',client:'a',name:'Procédure',text:'Les pièces reçues sont classées dans la GED. Vérifier les justificatifs chaque vendredi.',authorId:'u'}],
  cards:[{id:'c',tenant:'t',client:'a',title:'Collecte',content:'Les pièces reçues sont classées dans la GED.',sourceIds:['s'],status:'published',authorId:'other'}],
  tasks:[{id:'task',tenant:'t',client:'a',title:'Vérifier la GED',done:false,ownerId:'u'}],
  points:[{id:'point',tenant:'t',client:'a',title:'Date à confirmer',status:'open'}]};
 for(const list of Object.values(rows))for(const r of list)r.version=1;
 const members=[user,{id:'reader',tenant:'t',name:'Thomas',role:'reader',active:true,access:['a']}];
 const store={list:async(k,t)=>structuredClone((rows[k]??[]).filter(r=>r.tenant===t)),get:async(id,k,t)=>structuredClone((rows[k]??[]).find(r=>r.id===id&&r.tenant===t)??null),
  member:async(id,t)=>members.find(m=>m.id===id&&m.tenant===t),portfolioMembers:async t=>members.filter(m=>m.tenant===t),
  put:async(k,t,c,v)=>{const r={...v,id:crypto.randomUUID(),tenant:t,client:c,version:1};(rows[k]??=[]).push(r);return structuredClone(r)},
  update:async(r,v,p)=>{const old=Object.values(rows).flat().find(x=>x.id===r.id);assert.equal(old.version,v);Object.assign(old,p,{version:v+1});return structuredClone(old)},
  audit:async()=>{},rows:()=>rows,
  atomic:async fn=>{const before=structuredClone(rows);try{return await fn()}catch(e){rows=before;throw e}},
 };
 return store;
}
const request=()=>ontologyInput({question:'Camille part à la retraite, organisons le relais pour Atelier Lumière avec Thomas.',scope:'a'});
const output=actions=>({answer:'Voici les changements proposés.',questions:[],references:[],actions});
const action=(type,extra={})=>({type,clientId:'a',title:'Préparer le relais',ownerId:'reader',contributorId:'u',evidence:[],...extra});

test('ontology exposes only authorized objects, relations and readable source content',async()=>{
 const s=fixture(),graph=await ontologySnapshot(s,{...user,role:'reader',access:['a']});
 assert(!graph.objects.some(o=>o.id==='b'||o.id==='secret'));assert.equal(graph.texts.s.includes('GED'),true);
 assert(graph.relations.some(r=>r.type==='cites'&&r.from==='c'&&r.to==='s'));
 await s.update(await s.get('c','cards','t'),1,{status:'draft'});
 const restricted=await ontologySnapshot(s,{...user,role:'reader',access:['a']});assert(!restricted.objects.some(o=>o.id==='s'||o.id==='c'));
 const allowed=await ontologySnapshot(s,user,{allowClient:async c=>c.dataScope==='fictional'});assert(!allowed.objects.some(o=>o.id==='b'));
});

test('AI uses structured semantic read selection and can answer with no documents',async()=>{
 const snapshot=await ontologySnapshot(fixture(),user,{scope:'a'}),calls=[];
 const result=await interpretOntology({snapshot,input:ontologyInput({question:'Bonjour, à quoi sers-tu ?'}),modelId:'fixture'},async args=>{
  calls.push(args);return {output:calls.length===1?{readIds:[]}:{answer:'Je vous aide à préparer la reprise des dossiers.',questions:[],actions:[],references:[]}};
 });assert.equal(result.engine,'ai');assert.equal(calls.length,2);assert.equal(JSON.parse(calls[1].prompt).documents.length,0);
 assert.deepEqual(new Set(calls[0].schema.properties.readIds.items.enum),new Set(['c','s']));
 assert.equal(JSON.parse(calls[1].prompt).ontology.version,'handover-1');
});

test('AI can request clarification for an ambiguous colleague without any write',async()=>{
 const store=fixture(),snapshot=await ontologySnapshot(store,user),input=request();let calls=0;
 const result=await interpretOntology({snapshot,input},async()=>({output:++calls===1?{readIds:[]}:{answer:'Quel collègue reprend ces dossiers ?',questions:['Qui reprend Atelier Lumière ?'],actions:[],references:[]}}));
 assert.equal(result.questions.length,1);assert.equal((await store.list('campaigns','t')).length,0);
 assert.throws(()=>validateOntologyResult({...result,actions:[action('prepare_handover')]},snapshot,input));
});

test('unknown actions, cross-dossier targets, invalid owners, fabricated and unread evidence are rejected',async()=>{
 const snapshot=await ontologySnapshot(fixture(),user,{scope:'a'}),input=request();
 for(const bad of [action('delete_cabinet'),action('create_task',{ownerId:'outside'}),action('create_point',{clientId:'b'}),
  action('update_task',{targetId:'task',version:9}),action('create_task',{evidence:[{id:'s',version:1,quote:'Une phrase complètement inventée.'}]})])assert.throws(()=>validateOntologyResult(output([bad]),snapshot,input));
 let calls=0;await assert.rejects(interpretOntology({snapshot,input},async()=>({output:++calls===1?{readIds:[]}:{...output([]),references:[{id:'s',version:1,quote:'Les pièces reçues sont classées dans la GED.'}]}})));
 const reader={...snapshot,actor:{id:'reader',role:'reader'}};assert.throws(()=>validateOntologyResult(output([action('create_task')]),reader,input),e=>e.status===403);
});

test('multi-action handover is persistent, attributed, linked and replay-safe',async()=>{
 const store=fixture(),graph=await ontologySnapshot(store,user,{scope:'a'}),input=request();
 const result=validateOntologyResult(output([action('prepare_handover'),action('create_task',{title:'Vérifier les justificatifs',campaignId:'@new',evidence:[{id:'s',version:1,quote:'Vérifier les justificatifs chaque vendredi.'}]}),action('update_handover_plan',{campaignId:'@new',content:'Vérifier les justificatifs avec Thomas.'})]),graph,input);
 const run=await saveOntologyRun(store,user,graph,input,result);
 assert.equal((await store.list('campaigns','t')).length,0);
 const applied=await store.atomic(()=>applyOntologyRun(store,user,run.id,graph));
 assert.equal(applied.objects.length,3);const campaign=(await store.list('campaigns','t'))[0],task=(await store.list('tasks','t')).find(t=>t.ontologyRunId===run.id);
 assert.equal(campaign.readerId,'reader');assert.equal(task.campaignId,campaign.id);assert.equal(task.evidence.id,'s');
 assert((await ontologySnapshot(store,user,{scope:'a'})).relations.some(r=>r.type==='cites'&&r.from===task.id&&r.to==='s'));
 assert.deepEqual(await applyOntologyRun(store,user,run.id,await ontologySnapshot(store,user,{scope:'a'})),applied);
 assert.equal((await store.list('campaigns','t')).length,1);
});

test('source changes and role revocation invalidate prepared actions before any write',async()=>{
 const store=fixture(),graph=await ontologySnapshot(store,user,{scope:'a'}),input=request();
 const run=await saveOntologyRun(store,user,graph,input,validateOntologyResult(output([action('create_task')]),graph,input));
 await store.update(await store.get('s','sources','t'),1,{text:'Le document a changé.'});
 await assert.rejects(applyOntologyRun(store,user,run.id,await ontologySnapshot(store,user,{scope:'a'})),e=>e.status===409);
 await assert.rejects(applyOntologyRun(store,{...user,role:'reader'},run.id,await ontologySnapshot(store,{...user,role:'reader'},{scope:'a'})),e=>e.status===409);
 assert.equal((await store.list('tasks','t')).length,1);
});

test('handover reader is explicit and independent of the current dossier owner',async()=>{
 const graph=await ontologySnapshot(fixture(),user,{scope:'a'}),input=request();
 const result=validateOntologyResult(output([action('prepare_handover',{ownerId:'u',readerId:'reader',contributorId:'u'})]),graph,input);
 assert.equal(result.actions[0].ownerId,'reader');assert.equal(result.actions[0].contributorId,'u');
});

test('model corrects a missing owner semantically; no local default owner is injected',async()=>{
 const snapshot=await ontologySnapshot(fixture(),user,{scope:'a'}),input=request();let calls=0;
 const result=await interpretOntology({snapshot,input},async args=>{
  calls++;
  if(calls===1)return{output:{readIds:[]}};
  if(calls===2)return{output:output([action('create_task',{ownerId:null})])};
  assert.match(JSON.parse(args.prompt).validationError,/responsable/);
  return{output:output([action('create_task')])};
 });assert.equal(calls,3);assert.equal(result.actions[0].ownerId,'reader');
});

test('task updates, point creation and point closure execute with current versions',async()=>{
 const store=fixture(),graph=await ontologySnapshot(store,user,{scope:'a'}),input=request();
 const result=validateOntologyResult(output([action('update_task',{targetId:'task',version:1,title:'Vérifier la GED avec Thomas',done:true}),action('create_point',{title:'Confirmer le calendrier du départ'}),action('close_point',{targetId:'point',version:1})]),graph,input);
 const run=await saveOntologyRun(store,user,graph,input,result);await store.atomic(()=>applyOntologyRun(store,user,run.id,graph));
 assert.equal((await store.get('task','tasks','t')).done,true);assert.equal((await store.get('task','tasks','t')).ownerId,'reader');
 assert.equal((await store.get('point','points','t')).status,'closed');assert.equal((await store.list('points','t')).length,2);
});

test('a portfolio handover creates one campaign and checks every participant on every dossier',async()=>{
 const store=fixture(),input=ontologyInput({question:'Organisons la reprise de mes deux dossiers.'});let graph=await ontologySnapshot(store,user);
 const proposal=output([action('prepare_handover',{ownerId:'u',contributorId:'reader',clientIds:['a','b']}),action('create_task',{clientId:'b',ownerId:'u',campaignId:'@new'})]);
 assert.throws(()=>validateOntologyResult(proposal,graph,input),e=>e.status===403);
 (await store.member('reader','t')).access.push('b');graph=await ontologySnapshot(store,user);
 const result=validateOntologyResult(proposal,graph,input),run=await saveOntologyRun(store,user,graph,input,result);
 await store.atomic(()=>applyOntologyRun(store,user,run.id,graph));const campaigns=await store.list('campaigns','t');assert.equal(campaigns.length,1);assert.deepEqual(campaigns[0].clientIds,['a','b']);
 assert.equal((await store.list('tasks','t')).find(t=>t.client==='b').campaignId,campaigns[0].id);
});

test('uploaded document is imported once, cited and attached to the instruction as a draft',async()=>{
 const store=fixture(),graph=await ontologySnapshot(store,user,{scope:'a'}),input=ontologyInput({...request(),uploads:[{name:'Relais.txt',text:'Le repreneur doit vérifier les pièces reçues dans la GED.'}]});
 const result=validateOntologyResult(output([action('import_document',{targetId:'upload:0'}),action('create_instruction',{title:'Vérifier les pièces',content:'Le repreneur doit vérifier les pièces reçues dans la GED.',evidence:[{id:'upload:0',version:1,quote:'Le repreneur doit vérifier les pièces reçues dans la GED.'}]})]),graph,input);
 const run=await saveOntologyRun(store,user,graph,input,result);await store.atomic(()=>applyOntologyRun(store,user,run.id,graph));
 const card=(await store.list('cards','t')).find(c=>c.ontologyRunId===run.id);assert.equal(card.status,'draft');assert.equal(card.generated,true);
 assert(!card.evidence[0].id.startsWith('upload:'));assert(card.sourceIds.includes(card.evidence[0].id));
});

test('document revision invalidates dependent instructions and preserves its history',async()=>{
 const store=fixture(),graph=await ontologySnapshot(store,user,{scope:'a'}),input=request();
 const result=validateOntologyResult(output([action('revise_document',{targetId:'s',version:1,content:'Les pièces doivent être contrôlées dans la GED le jeudi.'})]),graph,input);
 const run=await saveOntologyRun(store,user,graph,input,result);await store.atomic(()=>applyOntologyRun(store,user,run.id,graph));
 assert.equal((await store.get('s','sources','t')).version,2);assert.equal((await store.get('c','cards','t')).invalidated,true);assert.equal((await store.list('source-versions','t')).length,1);
});

test('late execution failure rolls back the complete batch',async()=>{
 const store=fixture(),graph=await ontologySnapshot(store,user,{scope:'a'}),input=request();
 const result=validateOntologyResult(output([action('create_point'),action('create_instruction',{content:'Contrôler les pièces avant la reprise du dossier.',title:'Consigne'})]),graph,input);
 const run=await saveOntologyRun(store,user,graph,input,result),put=store.put;
 store.put=async(kind,...args)=>{if(kind==='cards')throw Error('Storage unavailable');return put(kind,...args)};
 await assert.rejects(store.atomic(()=>applyOntologyRun(store,user,run.id,graph)));
 assert.equal((await store.list('points','t')).length,1);assert.equal((await store.list('sources','t')).length,1);
 assert.equal((await store.get(run.id,'ontology-runs','t')).status,'proposed');
});

test('HTTP lifecycle verifies identity, ignores client-supplied actions and serializes repeated apply',async()=>{
 const store=fixture(),app=express();app.use(express.json());app.use((req,_res,next)=>{req.accountId=req.headers['x-fixture-user'];next()});let queue=Promise.resolve();
 const tenantWork=(id,fn)=>{const job=queue.then(()=>store.atomic(async()=>{if(id!=='u')throw Object.assign(Error('Connectez-vous.'),{status:401});return fn({},store,user)}));queue=job.catch(()=>{});return job};
 registerOntologyRoutes(app,{tenantWork,access:async()=>({model:'fixture'}),reserve:async()=>{},model:async({snapshot,input})=>validateOntologyResult(output([action('create_task')]),snapshot,input)});
 app.use((err,_req,res,_next)=>res.status(err.status??500).json({error:err.message}));const server=app.listen(0,'127.0.0.1');await once(server,'listening');
 const send=async(path,body,auth=true)=>{const response=await fetch('http://127.0.0.1:'+server.address().port+'/api'+path,{method:'POST',headers:{'content-type':'application/json',...(auth?{'x-fixture-user':'u'}:{})},body:JSON.stringify(body)});return{status:response.status,body:await response.json()}};
 try{
  assert.equal((await send('/ontology/chat',request(),false)).status,401);
  const plan=await send('/ontology/chat',request());assert.equal(plan.status,200);assert.equal((await store.list('tasks','t')).length,1);
  const path='/ontology/runs/'+plan.body.runId+'/apply';assert.equal((await send(path,{confirmed:false})).status,400);
  const replies=await Promise.all([send(path,{confirmed:true,actions:[action('delete_cabinet')]}),send(path,{confirmed:true})]);
  assert.deepEqual(replies.map(r=>r.status),[200,200]);assert.deepEqual(replies[0].body,replies[1].body);assert.equal((await store.list('tasks','t')).length,2);
 }finally{server.closeAllConnections();server.close()}
});

test('demo relay identifies every dossier and participant explicitly without granting extra access',async t=>{
 const old={...process.env};
 t.after(()=>{for(const k of ['TACIVORA_HOSTING_PROVIDER','TACIVORA_WORKERS_AI_URL'])if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k]});
 process.env.TACIVORA_HOSTING_PROVIDER='supabase';process.env.TACIVORA_WORKERS_AI_URL='https://example.invalid';
 const snapshot=await ontologySnapshot(fixture(),user,{scope:'a'}),input=request();
 let calls=0;
 const plan=await interpretOntology({snapshot,input,demo:true},async args=>{
  if(++calls===1)return {output:{readIds:[]}};
  const graph=JSON.parse(args.prompt).graph;
  assert.deepEqual(graph.dossiers.map(d=>d.clientId),['a']);
  assert.deepEqual(graph.members.map(m=>m.memberId).sort(),['reader','u']);
  assert.deepEqual(args.schema.clientId,['a']);
  assert(Object.values(args.schema.fieldsByType).every(fields=>fields.includes('clientId')));
  assert(!args.prompt.includes('Maison Rivage'));
  if(calls===2)return {output:output([action('prepare_handover',{clientId:'b'})])};
  assert.match(JSON.parse(args.prompt).validationError,/non accessible/);
  return {output:output([action('prepare_handover',{readerId:'reader',clientIds:['a']}),action('create_task',{campaignId:'@new'})])};
 });
 assert.equal(calls,3);assert.equal(plan.actions.length,2);assert(plan.actions.every(a=>a.clientId==='a'));
});

test('AI must correct handover plans that would split tasks between a new and an existing campaign',async()=>{
 const snapshot=await ontologySnapshot(fixture(),user,{scope:'a'});
 snapshot.objects.push({kind:'handover',id:'open',status:'collecte',contributorId:'u',readerId:'reader',clientIds:['a']});
 for(const demo of [false,true]){
  let count=0;
  const result=await interpretOntology({snapshot,input:request(),demo},async args=>{
   if(++count===1)return {output:{readIds:[]}};
   if(count===2)return {output:output([action('prepare_handover'),action('create_task',{campaignId:'open'})])};
   assert.match(JSON.parse(args.prompt).validationError,demo?/déjà ouverte/:/rester ensemble/);
   return {output:output([action('create_task',{campaignId:'open'}),action('update_handover_plan',{campaignId:'open',content:'Contacter le repreneur.'})])};
  });
  assert.equal(count,3);
  assert.deepEqual(result.actions.map(a=>a.campaignId),['open','open']);
 }
});

test('demo keeps a known plan date, rejects an invented deadline and respects explicit dates',async()=>{
 const snapshot=await ontologySnapshot(fixture(),user,{scope:'a'});
 snapshot.objects.push({kind:'handover',id:'open',status:'collecte',due:'2026-12-15',clientIds:['a']},
  {kind:'plan',clientId:'a',campaignId:'open',due:'2026-12-14'});
 const input=ontologyInput({question:'Prépare les tâches. Relance le 18 décembre 2026.'});
 let calls=0;
 const plan=await interpretOntology({snapshot,input,demo:true},async()=>({output:++calls===1?{readIds:[]}:output([
  action('update_handover_plan',{content:'Revoir les pièces',campaignId:'open',due:'2026-12-20'}),
  ...['2026-12-15','2026-12-20','2026-12-18'].map(due=>action('create_task',{campaignId:'open',due}))
 ])}));
 assert.deepEqual(plan.actions.map(a=>a.due),['2026-12-14','2026-12-15',null,'2026-12-18']);
 assert.match(plan.answer,/dates sans source/);
});
