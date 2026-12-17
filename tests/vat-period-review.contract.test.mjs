import test from 'node:test';
import assert from 'node:assert/strict';
import * as fx from './vat-period-review-fixtures.mjs';
import {registerResumptionBrief} from '../server/resumption-brief.mjs';
const endpoint='/api/clients/:id/resumption-brief';
const bucket='vat-review-receipts';
const deny=error=>[400,401,403,404,409].includes(error?.status);
const safe=out=>{
 const text=JSON.stringify(out);
 for(const marker of [...fx.REDACT,fx.foreignCard,fx.neighborCard,fx.laterSource,fx.staleSource,fx.invalidSource,fx.staleCard])assert(!text.includes(marker),'Out-of-scope or withdrawn value in product response: '+marker);
};
const publicShape=(response)=>{
 const c=response.comparison;
 if(c===undefined){
  assert(response.status==='closed'||response.period===null,'only closed or unspecified period can omit comparison');
  safe(response);return null;
 }
 assert(c&&['no-baseline','unknown','changed','unchanged'].includes(c.state),'expected typed and truthful comparison state');
 assert(Array.isArray(c.changes));
 assert.equal(typeof c.planVersionChanged,'boolean');
 for(const line of c.changes){
  assert(['proof-version-changed','proof-added','proof-unavailable'].includes(line.kind));
  if(line.kind==='proof-unavailable')assert.equal(line.evidence,null);
  else {
   const e=line.evidence;
   assert(e&&['card','source'].includes(e.kind)&&typeof e.id==='string'&&Number.isSafeInteger(e.version)&&typeof e.title==='string');
   assert.deepEqual(Object.keys(e).sort(),['id','kind','title','version'],'only a thin current reference');
  }
 }
 safe(response);
 return c;
};
function setup(t,{actor,unfiltered,now=()=> '2026-12-17T14:00:00.000Z'}={}){
 const f=fx.fixture({actor,unfiltered});
 f.data[bucket]=[];
 const methods=new Map();
 let canWrite=false;
 const mutations=[];
 const blocker=(...args)=>{assert.fail('forbidden callback/model/network invoked: '+args.length);};
 t.mock.method(globalThis,'fetch',async()=>blocker('fetch'));
 const app={};
 for(const method of ['get','put','post','patch','delete'])app[method]=(route,fn)=>methods.set(method+' '+route,fn);
 const oldPut=f.store.put;
 const oldUpdate=f.store.update;
 f.store.put=async(kind,tenant,client,value,id)=>{
  assert(canWrite,'a GET or rejected route attempted a write');
  if(kind!==bucket)return oldPut(kind,tenant,client,value,id);
  assert.equal(tenant,fx.tenant);assert.equal(client,fx.dossier);
  assert.equal(typeof id,'string','the dedicated receipt uses an idempotent canonical ID');
  assert(!f.data[bucket].some(row=>row.id===id),'insert would duplicate a receipt');
  const r=fx.row(id,client,structuredClone(value),tenant);
  f.data[bucket].push(r);mutations.push(['put',r.id]);return structuredClone(r);
 };
 f.store.update=async(row,expected,value)=>{
  assert(canWrite,'a GET or rejected route attempted a write');
  const at=f.data[bucket].findIndex(x=>x.id===row.id&&x.tenant===row.tenant&&x.client===row.client);
  if(at<0)return oldUpdate(row,expected,value);
  assert.equal(row.tenant,fx.tenant);assert.equal(row.client,fx.dossier);assert.equal(expected,f.data[bucket][at].version);
  const updated=fx.row(row.id,row.client,structuredClone(value),row.tenant,expected+1);
  f.data[bucket][at]=updated;mutations.push(['update',row.id]);return structuredClone(updated);
 };
 registerResumptionBrief(app,{
  tenantWork:async(accountId,callback)=>{
   const current=f.actor();
   if(current.active!==true||current.id!==accountId)throw Object.assign(Error('Accès test non autorisé.'),{status:403});
   return callback(undefined,f.store,current);
  },
  enable:()=>false,requireContext:f.authorize,requireAi:blocker,reserve:blocker,rank:blocker,now
 });
 const request=async(method,scope=fx.scope,body=null,allowReceipt=false)=>{
  const handler=methods.get(method+' '+endpoint);
  assert.equal(typeof handler,'function',method+' '+endpoint+' missing');
  const original=f.snapshot(), count=mutations.length, headers={};let dto;
  canWrite=allowReceipt;
  try{
   await handler({accountId:f.actor().id,params:{id:scope.clientId},query:{campaignId:scope.campaignId,planId:scope.planId},body},{
    set(k,v){if(typeof k==='string')headers[k.toLowerCase()]=v;else for(const [h,val] of Object.entries(k))headers[h.toLowerCase()]=val;return this;},
    json(value){dto=value;return this;}
   });
  }finally{
   canWrite=false;
   const after=f.snapshot();
   if(!allowReceipt) {
    assert.equal(mutations.length,count);
    assert.deepEqual(after,original,'read or denied call changed records/members');
   }else{
    delete after.data[bucket];delete original.data[bucket];
    assert.deepEqual(after,original,'confirmation may only affect private explicit review receipt, never tasks, journal, forms, campaigns or plan.');
   }
   assert.deepEqual(f.writes,[]);
  }
  assert.match(headers['cache-control']??'',/private.*no-store|no-store.*private/);
  assert.equal(dto.clientId,scope.clientId);
  assert.equal(dto.planId,scope.planId);
  assert.equal(dto.campaignId,scope.campaignId);
  publicShape(dto);
  return dto;
 };
 const get=scope=>request('get',scope);
 const put=(token,{scope=fx.scope,confirmed=true,override={},allowReceipt=false}={})=>request('put',scope,{campaignId:scope.campaignId,planId:scope.planId,confirmed,reviewToken:token,...override},allowReceipt);
 const seed=async(scope=fx.scope)=>{
  const first=await get(scope);
  assert.equal(first.comparison.state,'no-baseline');
  assert.equal(typeof first.comparison.reviewToken,'string');
  assert(first.comparison.reviewToken.length>=16);
  const saved=await put(first.comparison.reviewToken,{scope,allowReceipt:true});
  assert.equal(saved.comparison.state,'unchanged');
  assert(saved.comparison.confirmedAt);
  assert.deepEqual(saved.comparison.changes,[]);
  return {first,saved};
 };
 return {...f,methods,mutations,get,put,seed};
}

test('GET has no baseline even with a dossier-wide receipt, old digest/confirm date, and an acknowledged replacement',async t=>{
 const f=setup(t);
 f.data['handover-receipts'].push(fx.oldReceipt(),fx.exactReceipt()); // prior generic records cannot change the new private kind
 const result=await f.get();
 assert.equal(result.contract,'vat-handoff-v1');
 assert.equal(result.period,fx.period);
 assert.equal(result.comparison.state,'no-baseline');
 assert.equal(result.comparison.confirmedAt,null);
 assert.deepEqual(result.comparison.changes,[]);
 assert.equal(result.comparison.planVersionChanged,false);
 assert(result.evidence.some(x=>x.kind==='card'&&x.id===fx.selectedCard&&x.version===5));
 assert(result.evidence.some(x=>x.kind==='source'&&x.id===fx.validSource&&x.version===3));
 assert.deepEqual(f.mutations,[]);
});

test('same receipt is never shared across exact campaign, exact plan, dossier, cabinet, or individual',async t=>{
 const f=setup(t,{unfiltered:true});
 const {saved}=await f.seed();
 assert.equal(f.data[bucket].length,1);
 for(const scope of [fx.viaSameMonth,fx.viaOtherMonth]){
  const other=await f.get(scope);
  assert.equal(other.comparison.state,'no-baseline');
  assert.deepEqual(other.comparison.changes,[]);
  assert.notEqual(other.comparison.reviewToken,saved.comparison.reviewToken);
 }
 await assert.rejects(f.get({...fx.scope,planId:fx.neighborPlan}),{status:404});
 await assert.rejects(f.get({...fx.scope,planId:fx.laterPlan}),{status:404});
 await assert.rejects(f.get({...fx.scope,clientId:fx.neighbor,planId:fx.neighborPlan}),{status:404});
 await assert.rejects(f.get({...fx.scope,clientId:fx.outsider}),{status:404});
 f.setActor(fx.colleague);
 f.data['handover-plans'].find(x=>x.id===fx.neighborPlan).vat.cardId=null;
 f.data.tasks=f.data.tasks.filter(x=>x.client!==fx.neighbor);
 const neighbor=await f.get({...fx.scope,clientId:fx.neighbor,planId:fx.neighborPlan});
 assert.equal(neighbor.comparison.state,'no-baseline');
 assert.equal(neighbor.comparison.reviewToken,null,'unverifiable history with no current proof cannot be confirmed');
 const own=await f.get();
 assert.equal(own.comparison.state,'no-baseline','same-name authorized colleague did not confirm this');
 assert.notEqual(own.comparison.reviewToken,saved.comparison.reviewToken);
 assert.equal(f.data[bucket].length,1);
});

test('stored exact baseline does not jump to a new month even when the same plan ID is edited in place',async t=>{
 const f=setup(t);await f.seed();
 const plan=f.data['handover-plans'].find(x=>x.id===fx.selectedPlan);
 plan.vat.period=fx.laterPeriod;plan.version++;
 const newer=await f.get();
 assert.equal(newer.period,fx.laterPeriod);
 assert.equal(newer.comparison.state,'no-baseline');
 assert.deepEqual(newer.comparison.changes,[]);
 assert.equal(newer.comparison.confirmedAt,null);
});

test('missing period is not invented from dates, campaign title, or another period receipt',async t=>{
 const f=setup(t);await f.seed();
 const plan=f.data['handover-plans'].find(x=>x.id===fx.selectedPlan);
 for(const period of ['',null,'    ']){
  plan.vat.period=period;plan.version++;
  const result=await f.get();
  assert.equal(result.period,null);
  assert.equal(result.comparison,undefined,'no month should result in no actionable comparison at all');
 }
});

test('read-only comparison detects only current revalidated proof versions and tracks plan edits separately',async t=>{
 const f=setup(t);await f.seed();
 const card=f.data.cards.find(x=>x.id===fx.selectedCard);
 const source=f.data.sources.find(x=>x.id===fx.validSource);
 const newTitle='Consigne corrigée, dossier fictif';
 card.version=6;card.title=newTitle;
 source.version=4; source.name='Justificatif courant 4';
 card.sourceVersions[fx.validSource]=4;
 const task=f.data.tasks.find(x=>x.evidence?.id===fx.validSource);
 task.evidence.version=4;
 const result=await f.get();
 assert.equal(result.comparison.state,'changed');
 assert.equal(result.comparison.planVersionChanged,false);
 const refs=result.comparison.changes.map(x=>x.evidence).filter(Boolean);
 assert(refs.some(x=>x.id===fx.selectedCard&&x.version===6&&x.title===newTitle));
 assert(refs.some(x=>x.id===fx.validSource&&x.version===4&&x.title===source.name));
 assert(refs.every(x=>x.id===fx.selectedCard&&x.version===6||x.id===fx.validSource&&x.version===4));
 const plan=f.data['handover-plans'].find(x=>x.id===fx.selectedPlan);
 plan.version++;plan.nextAction='Nouvelle prochaine action fictive';
 const edited=await f.get();
 assert.equal(edited.comparison.planVersionChanged,true);
 assert.equal(edited.comparison.state,'changed');
 assert.equal(f.mutations.length,1,'comparison is a read, not a confirmation');
});

test('source replacement/withdrawal and unpublished or deleted cards do not expose old titles, IDs, or quote',async t=>{
 const f=setup(t);await f.seed();
 const card=f.data.cards.find(x=>x.id===fx.selectedCard);
 const source=f.data.sources.find(x=>x.id===fx.validSource);
 card.status='archived';card.invalidated=true;card.title='NE_PAS_AFFICHER_Ancienne version fiche';
 source.deleted=true;source.version=4;source.name='NE_PAS_AFFICHER_Ancienne preuve';
 const result=await f.get();
 assert.equal(result.comparison.state,'unknown','loss of accessibility is not proof of the nature of the change');
 assert.equal(result.comparison.reviewToken,null);
 assert.equal(result.comparison.changes.filter(x=>x.kind==='proof-unavailable').length,1,'unavailable refs use one generic entry, not historical enumeration');
 assert(result.comparison.changes.every(x=>x.evidence===null),'old pointer must never be shown');
 assert(!JSON.stringify(result).includes(fx.selectedCard));
 assert(!JSON.stringify(result).includes(fx.validSource));
 assert(!JSON.stringify(result).includes(fx.selectedCardTitle));
 assert(!JSON.stringify(result).includes(fx.selectedSourceTitle));
 assert.deepEqual(result.evidence,[]);
});

test('active authorized proof changing between GET and explicit confirmation invalidates the old token without side effects',async t=>{
 const f=setup(t);
 const before=await f.get();
 f.data.cards.find(x=>x.id===fx.selectedCard).version++;
 await assert.rejects(f.put(before.comparison.reviewToken),{status:409});
 assert.deepEqual(f.mutations,[]);
 const fresh=await f.get();
 assert.notEqual(fresh.comparison.reviewToken,before.comparison.reviewToken);
 const saved=await f.put(fresh.comparison.reviewToken,{allowReceipt:true});
 assert.equal(saved.comparison.state,'unchanged');
 assert.equal(f.mutations.length,1);
});

test('editor and different exact period/plan cannot reuse another viewer or another plan token',async t=>{
 const f=setup(t);
 const first=await f.get();
 await assert.rejects(f.put(first.comparison.reviewToken,{scope:fx.viaSameMonth}),deny);
 await assert.rejects(f.put(first.comparison.reviewToken,{scope:fx.viaOtherMonth}),deny);
 await assert.rejects(f.put(first.comparison.reviewToken,{confirmed:false}),deny);
 await assert.rejects(f.put(first.comparison.reviewToken,{confirmed:'true'}),deny);
 f.setActor(fx.colleague);
 await assert.rejects(f.put(first.comparison.reviewToken),deny);
 await assert.rejects(f.put(undefined),deny);
 assert.equal(f.mutations.length,0);
});

test('revocation, role restriction, and cabinet data policy deny read and confirm on next request',async t=>{
 const f=setup(t);await f.seed();const first=await f.get();
 const keep=fx.reader;
 f.setActor({...keep,active:false});
 await assert.rejects(f.get(),{status:403});
 await assert.rejects(f.put(first.comparison.reviewToken),{status:403});
 f.setActor({...keep,access:[fx.neighbor]});
 await assert.rejects(f.get(),{status:404});
 await assert.rejects(f.put(first.comparison.reviewToken),{status:404});
 f.setActor(keep);f.setAuthorize(false);
 await assert.rejects(f.get(),{status:403});
 await assert.rejects(f.put(first.comparison.reviewToken),{status:403});
 f.setAuthorize(true);f.data.clients.find(x=>x.id===fx.dossier).status='archived';
 await assert.rejects(f.get(),{status:404});
 await assert.rejects(f.put(first.comparison.reviewToken),{status:404});
 assert.equal(f.mutations.length,1);
});

test('repeating identical explicit save is idempotent; another period creates a distinct private scoped record',async t=>{
 const f=setup(t);const {first,saved}=await f.seed();
 const repeated=await f.put(first.comparison.reviewToken,{allowReceipt:true});
 assert.equal(repeated.comparison.state,'unchanged');
 assert.equal(repeated.comparison.confirmedAt,saved.comparison.confirmedAt);
 assert.equal(f.mutations.length,1,'repeat request must leave same snapshot untouched');
 const target=f.data['handover-plans'].find(x=>x.id===fx.laterPlan);
 target.vat.cardId='justificatif-courant-explicite-decembre';
 f.data.cards.push(fx.row(target.vat.cardId,fx.dossier,{status:'published',title:'Consigne décembre explicitement liée',invalidated:false},fx.tenant,3));
 await f.seed(fx.viaOtherMonth);
 assert.equal(f.mutations.length,2);
 assert.equal(f.data[bucket].length,2);
 assert.notEqual(f.data[bucket][0].id,f.data[bucket][1].id);
 for(const r of f.data[bucket]){
  const text=JSON.stringify(r);
  for(const marker of [fx.selectedCardTitle,fx.selectedSourceTitle,...fx.REDACT])assert(!text.includes(marker),'private review record needs versioned pointers, not raw payload/name: '+marker);
 }
});

test('active review and parsed versioned source evidence only: stale old reference is not silently replaced',async t=>{
 const f=setup(t);await f.seed();
 const src=f.data.sources.find(x=>x.id===fx.validSource);
 src.version++;
 src.name='NE_PAS_AFFICHER_nouveau titre non référencé';
 const response=await f.get();
 assert.equal(response.comparison.state,'unknown');
 assert(!response.evidence.some(x=>x.id===fx.validSource));
 assert(response.comparison.changes.some(x=>x.kind==='proof-unavailable'&&x.evidence===null));
 assert(!JSON.stringify(response).includes(fx.validSource));
});

test('closed or completed VAT plan does not produce receipt prompts or historical details',async t=>{
 const f=setup(t);await f.seed();const first=await f.get();
 const plan=f.data['handover-plans'].find(x=>x.id===fx.selectedPlan);
 plan.vat.completed=true;
 const closed=await f.get();
 assert.equal(closed.status,'closed');
 assert.equal(closed.comparison,undefined);
 assert.deepEqual(closed.evidence,[]);
 await assert.rejects(f.put(first.comparison.reviewToken),deny);
 assert.equal(f.mutations.length,1);
});

test('malformed own baseline is unknown and cannot authorize a replacement write',async t=>{
 const f=setup(t);await f.seed();
 const receipt=f.data[bucket][0], original=structuredClone(receipt);
 for(const invalid of [
  {period:fx.laterPeriod},{authorId:fx.colleague.id},{campaignId:fx.laterCampaign},{planId:fx.sisterPlan},
  {confirmedAt:'2026-02-31T12:30:01.000Z'},{evidence:[{kind:'dossier',id:'invalid',version:4}]},
  {evidence:[...original.evidence,original.evidence[0]]},{signature:'invalid'},{version:0}
 ]){
  f.data[bucket][0]={...original,...invalid};
  const res=await f.get();
  assert.equal(res.comparison.state,'unknown');
  assert.equal(res.comparison.confirmedAt,null);
  assert.deepEqual(res.comparison.changes,[]);
  assert.equal(res.comparison.reviewToken,null);
  await assert.rejects(f.put(res.comparison.reviewToken),{status:400});
  await assert.rejects(f.put(original.signature),{status:409});
 }
 assert.equal(f.mutations.length,1);
});

test('read-only historical comparison never upgrades the original dossier-wide confirmation',async t=>{
 const f=setup(t);const old=fx.oldReceipt();
 f.data['handover-receipts'].push(old);
 const {first}=await f.seed();
 assert.equal(first.comparison.state,'no-baseline');
 assert.deepEqual(f.data['handover-receipts'],[old]);
});
