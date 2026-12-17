import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {registerHandoverRoutes} from '../server/handover-routes.mjs';
import {projectConversationHandoverCards} from '../shared/conversation-handover.mjs';

const seed=JSON.parse(readFileSync(new URL('../src/demo-seed.json',import.meta.url),'utf8'));
const clientId='client-atelier';
const tenant='demo-conseil';
const note='Thomas vérifie les pièces reçues le vendredi.';
const actor=id=>structuredClone(seed.users.find(user=>user.id===id));
const source=seed.sources.find(s=>s.client===clientId&&s.status==='ready'&&!s.deleted&&s.text.length>20);
const card=seed.cards.find(c=>c.client===clientId&&c.status==='published'&&!c.invalidated&&c.content.length>20);
const references=[
 {kind:'source',id:source.id,version:source.version,quote:source.text.slice(0,40).trim()},
 {kind:'card',id:card.id,version:card.version,quote:card.content.slice(44,100).trim()},
];
const payload=()=>({confirmed:true,captureId:crypto.randomUUID(),items:[{kind:'conversation',topic:'workflow',quote:note},...references],missingFields:['deadline','owner']});

function fixture(ready=true){
 const records=structuredClone(seed),writes=[],route=new Map();
 const store={
  list:async(kind,owner)=>(records[kind]??[]).filter(row=>row.tenant===owner),
  get:async(id,kind,owner)=>(records[kind]??[]).find(row=>row.id===id&&row.tenant===owner)??null,
  put(kind,owner,client,fields){const row={id:crypto.randomUUID(),tenant:owner,client,version:1,...fields};(records[kind]??=[]).push(row);writes.push({op:'put',kind,id:row.id});return row;},
  update(row,version,fields){assert.equal(version,row.version);writes.push({op:'update',id:row.id});return Object.assign(row,fields,{version:version+1});},
  audit(_user,event){writes.push({op:'audit',event});},
 };
 const app=Object.fromEntries(['get','post','patch','put','delete'].map(method=>[method,(path,cb)=>route.set(method+':'+path,cb)]));
 registerHandoverRoutes(app,{work:(req,finish)=>finish(store,req.actor),realPortfolioAllowed:async()=>ready});
 const dispatch=async(path,params,body,user=actor('user-lea'))=>{
  let response;await route.get('post:'+path)({params,body,actor:user},{json:result=>{response=result;}});return response;
 };
 return {records,writes,store,dispatch,save:(body,user,id=clientId)=>dispatch('/api/clients/:id/conversation-handover-drafts',{id},body,user)};
}

test('confirmed cabinet route saves one standard draft, literal colleague statement, unknowns, and real typed proof links',async()=>{
 const f=fixture(),body=payload(),before=structuredClone({campaigns:f.records.campaigns,tasks:f.records.tasks,points:f.records.points,interviews:f.records.interviews});
 const {draft}=await f.save(body),saved=f.records.cards.find(c=>c.id===draft.id);
 assert.deepEqual(Object.keys(draft),['id','version','title','status']);
 assert.equal(saved.category,'handover');assert.equal(saved.status,'draft');assert.equal(saved.engine,'human');
 assert.match(saved.content,/Déclaration du collègue, non vérifiée/);assert.ok(saved.content.includes(note));
 assert.match(saved.content,/À confirmer/);assert.match(saved.content,/Quelle échéance a été confirmée/);
 assert.ok(saved.sourceIds.includes(source.id));assert.ok(!saved.sourceIds.includes(card.id));
 assert.equal(saved.handoverEvidence.length,2);
 assert.ok(saved.handoverEvidence.every(ref=>ref.version===1&&Number.isInteger(ref.start)&&Number.isInteger(ref.length)&&!Object.hasOwn(ref,'quote')));
 for(const ref of references)assert.ok(!JSON.stringify(saved).includes(ref.quote));
 assert.equal(f.writes.filter(w=>w.kind==='cards'&&w.op==='put').length,1);
 assert.equal(f.writes.filter(w=>w.kind==='sources'&&w.op==='put').length,1); // ordinary unverified draft source
 assert.deepEqual({campaigns:f.records.campaigns,tasks:f.records.tasks,points:f.records.points,interviews:f.records.interviews},before);
 const viewed=projectConversationHandoverCards(f.records.cards,f.records.sources,actor('user-lea')).find(c=>c.id===saved.id);
 assert.equal(viewed.conversationHandoverDraft,true);assert.equal(viewed.handoverEvidenceStale,false);
 assert.deepEqual(viewed.evidence,references);assert.ok(!Object.hasOwn(viewed,'handoverIntakeHash'));
 const count=f.writes.length;assert.deepEqual(await f.save(body),{draft});assert.equal(f.writes.length,count);
 await assert.rejects(f.save({...body,missingFields:[]}),{status:409});assert.equal(f.writes.length,count);
});

test('entitlement, ACL, explicit confirmation and allowlist fail closed with no writes',async()=>{
 const blocked=fixture(false);await assert.rejects(blocked.save(payload()),{status:403});assert.deepEqual(blocked.writes,[]);
 const f=fixture(),valid=payload();
 for(const [request,user,id,status] of [
  [{...valid,confirmed:false},undefined,clientId,400],
  [{...valid,transcript:'Texte non sélectionné'},undefined,clientId,400],
  [{...valid,missingFields:['password']},undefined,clientId,400],
  [valid,actor('user-thomas'),clientId,403],
  [valid,{...actor('user-lea'),active:false},clientId,403],
  [valid,{...actor('user-camille'),access:['client-maison']},clientId,404],
  [valid,actor('user-lea'),'absent',404],
 ])await assert.rejects(f.save(request,user,id),{status});
 assert.deepEqual(f.writes,[]);
});

test('proof version, literal quotation and client must all match before the first write',async()=>{
 const f=fixture(),valid=payload();
 const wrong=seed.sources.find(s=>s.client==='client-maison'&&s.status==='ready'&&!s.deleted&&s.text.length>20);
 for(const ref of [
  {...references[0],quote:'Une nouvelle citation recréée, pas dans la source.'},
  {...references[0],version:references[0].version+1},
  {kind:'source',id:wrong.id,version:wrong.version,quote:wrong.text.slice(0,30)},
 ])await assert.rejects(f.save({...valid,items:[valid.items[0],ref]}),{status:409});
 assert.deepEqual(f.writes,[]);
});

test('archived or revised proof disappears from the current view and refuses later publication',async()=>{
 const f=fixture(),{draft}=await f.save(payload()),saved=f.records.cards.find(c=>c.id===draft.id);
 f.records.cards.find(c=>c.id===card.id).status='archived';
 f.records.sources.find(s=>s.id===source.id).version++;
 const view=projectConversationHandoverCards(f.records.cards,f.records.sources,actor('user-lea')).find(c=>c.id===draft.id);
 assert.deepEqual(view.evidence,[]);assert.ok(view.handoverEvidenceStale);assert.ok(!view.sourceIds.includes(source.id));
 assert.ok(view.content.includes(note));
 const count=f.writes.length;
 await assert.rejects(f.dispatch('/api/cards/:id/publish',{id:draft.id},{confirmed:true,version:saved.version},actor('user-nora')),{status:409});
 assert.equal(f.writes.length,count);assert.equal(saved.status,'draft');
});
