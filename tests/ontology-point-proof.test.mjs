import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyOntologyRun, ontologyInput, ontologySnapshot, saveOntologyRun, validateOntologyResult} from '../shared/handover-ontology.mjs';

const admin = {id:'lea',tenant:'cabinet',name:'Léa',role:'admin',active:true};
const reader = {id:'jo',tenant:'cabinet',name:'Jo',role:'reader',active:true,access:['a']};
const quote = 'Le mandat signé est attendu avant la reprise.';
function fixture() {
  const rows = [];
  const store = {
    list(kind,tenant) { return structuredClone(rows.filter(row=>row.kind===kind&&row.tenant===tenant)); },
    get(id,kind,tenant) { return structuredClone(rows.find(row=>row.id===id&&row.kind===kind&&row.tenant===tenant)); },
    portfolioMembers() { return [admin,reader]; },
    put(kind,tenant,client,fields) {
      const row={id:crypto.randomUUID(),kind,tenant,client,version:1,...fields};
      rows.push(structuredClone(row));
      return row;
    },
    update(row,version,fields) {
      const existing=rows.find(r=>r.id===row.id&&r.kind===row.kind&&r.tenant===row.tenant);
      assert.equal(existing.version,version);
      Object.assign(existing,structuredClone(fields),{version:version+1});
      return structuredClone(existing);
    },
    audit() {},
  };
  for(const id of ['a','b']) store.put('clients','cabinet',null,{id});
  const put=(kind,client,fields)=>store.put(kind,'cabinet',client,fields);
  const source=put('sources','a',{id:'source-a',name:'Mandat',text:quote,version:4,deleted:false});
  const card=put('cards','a',{id:'card-a',title:'Contrôle',content:quote,status:'published',sourceIds:[source.id]});
  const other=put('sources','b',{id:'source-b',name:'Autre',text:quote,deleted:false});
  const draft=put('cards','a',{id:'card-draft',title:'Contrôle provisoire',content:quote,status:'draft'});
  return {store,put,source,card,other,draft};
}
async function save(fixture,actions,inputFields={},options={persistPointLinks:true}) {
  const {store}=fixture;
  const input=ontologyInput({question:'Préparer un point à vérifier.',scope:'a',...inputFields});
  const snapshot=await ontologySnapshot(store,admin,{scope:'a'});
  const result=validateOntologyResult({answer:'Voici la proposition.',actions},snapshot,input);
  const run=await saveOntologyRun(store,admin,snapshot,input,result);
  const before = store.list('points',admin.tenant).length;
  const applied=await applyOntologyRun(store,admin,run.id,snapshot,options);
  assert.equal(store.list('points',admin.tenant).length,before+1);
  assert.deepEqual(await applyOntologyRun(store,admin,run.id,await ontologySnapshot(store,admin)),applied);
  for(const saved of applied.objects)assert.deepEqual(Object.keys(saved),['type','id','clientId']);
  return applied.objects.find(o=>o.type==='create_point').id;
}
const ref=row=>({id:row.id,version:row.version,quote});
const point=sources=>({type:'create_point',clientId:'a',title:'Mandat à confirmer',evidence:sources.map(ref)});
const kindRef=(kind,row)=>({kind,id:row.id,version:row.version});
async function graph(store,id,user=admin) {
  const view=await ontologySnapshot(store,user);
  return {point:view.objects.find(o=>o.kind==='point'&&o.id===id),
    cites:view.relations.filter(r=>r.type==='cites'&&r.from===id).map(r=>r.to)};
}

test('an approved point stores exact validated references once, without copying quotes',async()=>{
  const f=fixture();
  const id=await save(f,[point([f.source,f.source,f.card,f.draft])]);
  const stored=f.store.get(id,'points','cabinet');
  assert.deepEqual(stored.proofRefs,[kindRef('source',f.source),kindRef('card',f.card)]);
  for(const key of ['evidence','evidenceList','sourceIds'])assert.equal(Object.hasOwn(stored,key),false);
  assert.doesNotMatch(JSON.stringify(stored),/mandat signé est attendu/);
  const visible=await graph(f.store,id,reader);
  assert.deepEqual(visible.point.proofRefs,stored.proofRefs);
  assert.deepEqual(visible.cites,[f.source.id,f.card.id]);
  const snapshot=await ontologySnapshot(f.store,admin,{scope:'a'});
  const input=ontologyInput({question:'Vérifier les données du point.',scope:'a'});
  const output=validateOntologyResult({answer:'Ce point est traité.',actions:[{type:'close_point',clientId:'a',targetId:id,version:1}]},snapshot,input);
  const run=await saveOntologyRun(f.store,admin,snapshot,input,output);
  await applyOntologyRun(f.store,admin,run.id,snapshot);
  assert.deepEqual(f.store.get(id,'points','cabinet').proofRefs,stored.proofRefs);
});

test('invalidated cards, replacement versions and reader-only coverage stay properly scoped',async()=>{
  const f=fixture();
  const id=await save(f,[point([f.source,f.card])]);
  f.store.update(f.card,f.card.version,{invalidated:true});
  assert.deepEqual((await graph(f.store,id,reader)).cites,[]);
  assert.deepEqual((await graph(f.store,id)).cites,[f.source.id]);
  f.store.update(f.source,f.source.version,{text:'Version suivante.'});
  assert.deepEqual((await graph(f.store,id)).cites,[]);
  assert.equal(Object.hasOwn((await graph(f.store,id)).point,'proofRefs'),false);
});

test('legacy rows are not expanded; scope mismatches and withdrawn sources remain hidden',async()=>{
  const f=fixture();
  const p=f.put('points','a',{title:'Point historique',owner:'Léa',status:'open',due:null,evidence:[ref(f.source)]});
  const v=(await graph(f.store,p.id)).point;
  assert.deepEqual(v,{kind:'point',id:p.id,version:1,clientId:'a',title:'Point historique',status:'open',owner:'Léa',due:null});
  const wrong=f.put('points','a',{title:'Point hérité',status:'open',proofRefs:[kindRef('source',f.other),kindRef('card',f.source)]});
  assert.deepEqual((await graph(f.store,wrong.id)).cites,[]);
  const id=await save(f,[point([f.source])]);
  f.store.update(f.source,f.source.version,{deleted:true});
  assert.deepEqual((await graph(f.store,id)).cites,[]);
});

test('a proof from an uploaded document refers to the stored source, not the upload placeholder',async()=>{
  const f=fixture();
  const id=await save(f,[
    {type:'import_document',clientId:'a',targetId:'upload:0'},
    point([{id:'upload:0',version:1}]),
  ],{uploads:[{name:'Pièce fictive.txt',text:quote}]});
  const stored=f.store.get(id,'points','cabinet');
  const imported=f.store.list('sources','cabinet').find(row=>row.name==='Pièce fictive.txt');
  assert.ok(imported);
  assert.deepEqual(stored.proofRefs,[kindRef('source',imported)]);
  assert.deepEqual((await graph(f.store,id)).cites,[imported.id]);
  assert.deepEqual((await graph(f.store,id,reader)).cites,[]);
});

test('read-first mode does not write new links; switching it back off keeps prior links readable',async()=>{
  const f=fixture();
  const action={...point([f.source,f.card]),ownerId:admin.id};
  const before=await save(f,[action],{},{}); // omitted flag is off
  const enabled=await save(f,[action],{},{persistPointLinks:true});
  const after=await save(f,[action],{},{persistPointLinks:false});
  for(const id of [before,after]){
    const row=f.store.get(id,'points','cabinet');
    assert.equal(row.owner,admin.name);
    assert.equal(Object.hasOwn(row,'ownerId'),false);
    assert.equal(Object.hasOwn(row,'proofRefs'),false);
    assert.equal(Object.hasOwn(row,'evidence'),false);
    assert.deepEqual((await graph(f.store,id)).cites,[]);
  }
  const retained=await graph(f.store,enabled);
  assert.equal(retained.point.ownerId,admin.id);
  assert.deepEqual(retained.cites,[f.source.id,f.card.id]);
});

test('hosted confirmation reads only the server opt-in; switching off leaves previous point links readable',async()=>{
  const {registerOntologyRoutes}=await import('../server/ontology-routes.mjs');
  const f=fixture(), handlers=new Map(), noop=()=>{};
  registerOntologyRoutes({post:(path,handler)=>handlers.set(path,handler),get:noop,patch:noop},{
    tenantWork:(_accountId,fn)=>fn(null,f.store,admin),access:async()=>true,reserve:noop,
  });
  const apply=handlers.get('/api/ontology/runs/:id/apply');
  const flag='TACIVORA_AI_POINT_LINK_WRITES', previous=process.env[flag];
  const input=ontologyInput({question:'Clarifier le mandat.',scope:'a'});
  async function confirm(title){
    const snapshot=await ontologySnapshot(f.store,admin,{scope:'a'});
    const result=validateOntologyResult({answer:'Proposition',actions:[
      {...point([f.source]),title,ownerId:admin.id,due:'2027-01-12'},
    ]},snapshot,input);
    const run=await saveOntologyRun(f.store,admin,snapshot,input,result);
    // Only the server's setting counts; confirmation data does not enable links.
    const replay=()=>apply({accountId:admin.id,params:{id:run.id},body:{confirmed:true,persistPointLinks:true}},{json:value=>value});
    const applied=await replay(), row=f.store.get(applied.objects[0].id,'points',admin.tenant);
    assert.equal(row.title,title);assert.equal(row.owner,admin.name);assert.equal(row.due,'2027-01-12');
    assert.equal(row.status,'open');assert.doesNotMatch(JSON.stringify(row),/mandat signé est attendu|sourceIds|evidence/);
    return {row,applied,replay};
  }
  try {
    delete process.env[flag];
    const off=await confirm('Sans activation');
    assert.equal('ownerId' in off.row,false);assert.equal('proofRefs' in off.row,false);
    process.env[flag]='true';
    const on=await confirm('Activation explicite');
    assert.equal(on.row.ownerId,admin.id);assert.deepEqual(on.row.proofRefs,[kindRef('source',f.source)]);
    assert.deepEqual(await off.replay(),off.applied);
    assert.equal('proofRefs' in f.store.get(off.row.id,'points',admin.tenant),false);
    process.env[flag]='false';
    const stopped=await confirm('Après désactivation');
    assert.equal('ownerId' in stopped.row,false);assert.equal('proofRefs' in stopped.row,false);
    assert.deepEqual(await on.replay(),on.applied);
    const read=await graph(f.store,on.row.id,reader);
    assert.equal(read.point.ownerId,admin.id);assert.deepEqual(read.point.proofRefs,on.row.proofRefs);
    assert.equal(f.store.list('points',admin.tenant).length,3);
  } finally {
    if(previous===undefined)delete process.env[flag];else process.env[flag]=previous;
  }
});
