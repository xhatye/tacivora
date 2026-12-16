import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOntologyRun, ontologyInput, ontologySnapshot, saveOntologyRun, validateOntologyResult,
} from '../shared/handover-ontology.mjs';

const user = {id:'lea', tenant:'cabinet', name:'Léa', role:'admin', active:true};
function fixture() {
  const rows = [];
  const member = (id,access,active=true) => ({id,tenant:user.tenant,name:'Alex',role:'contributor',access,active});
  const members = [user, member('alex-1',['a']), member('alex-2',['a']), member('alex-b',['b']), member('alex-inactive',['a'],false)];
  const store = {
    list(kind,t) { return structuredClone(rows.filter(row => row.kind===kind && row.tenant===t)); },
    get(id,kind,t) { return structuredClone(rows.find(row => row.id===id && row.kind===kind && row.tenant===t)); },
    portfolioMembers(t) { return members.filter(member => member.tenant===t); },
    put(kind,tenant,client,fields) {
      const row = {id:crypto.randomUUID(),kind,tenant,client,version:1,...fields};
      rows.push(JSON.parse(JSON.stringify(row)));
      return row;
    },
    update(row,version,fields) {
      const previous = rows.find(item => item.id===row.id);
      assert.equal(version,previous.version);
      const replacement = JSON.parse(JSON.stringify(fields));
      return Object.assign(previous,replacement,{version:version+1});
    },
    audit() {},
  };
  for(const id of ['a','b']) store.put('clients',user.tenant,null,{id});
  return {store,members};
}

async function propose(store, actions) {
  const input = ontologyInput({question:'Clarifie les points de reprise du dossier.'});
  const snapshot = await ontologySnapshot(store,user);
  const result = validateOntologyResult({answer:'Proposition à vérifier.',actions},snapshot,input);
  return {snapshot,run:await saveOntologyRun(store,user,snapshot,input,result)};
}
const point = (title,ownerId) => ({type:'create_point',clientId:'a',title,ownerId});
const assignment = (snapshot,id) => snapshot.relations.find(r => r.type==='assignedTo' && r.from===id);

test('ontology persists each exact assignee when two members share a name',async () => {
  const {store} = fixture();
  const {run,snapshot} = await propose(store,[point('Facture fournisseur','alex-2'),point('Note de crédit','alex-1')]);
  assert.deepEqual(store.list('points',user.tenant),[]);
  const {objects} = await applyOntologyRun(store,user,run.id,snapshot,{persistPointLinks:true});
  const graph = await ontologySnapshot(store,user);
  for (const [i,ownerId] of ['alex-2','alex-1'].entries()) {
    const {id} = objects[i];
    const stored = store.get(id,'points',user.tenant);
    assert.equal(stored.owner,'Alex');
    assert.equal(stored.ownerId,ownerId);
    assert.equal(graph.objects.find(o => o.id===id).ownerId,ownerId);
    assert.deepEqual(assignment(graph,id),{type:'assignedTo',from:id,to:ownerId});
  }
});

test('legacy labels and unassigned points keep their old shape and never infer a member by name',async () => {
  const {store} = fixture();
  const old = store.put('points',user.tenant,'a',{id:'legacy',title:'Contrôle manuel',status:'open',owner:'Alex',due:null});
  const {run,snapshot} = await propose(store,[point('Justificatif à demander',null)]);
  const legacy = {kind:'point',id:'legacy',version:1,clientId:'a',title:old.title,status:'open',owner:'Alex',due:null};
  assert.deepEqual(snapshot.objects.find(o => o.id==='legacy'),legacy);
  assert.equal(JSON.stringify(snapshot.objects.find(o => o.id==='legacy')),JSON.stringify(legacy));
  assert.equal(assignment(snapshot,'legacy'),undefined);
  const {objects:[{id}]} = await applyOntologyRun(store,user,run.id,snapshot);
  const stored = store.get(id,'points',user.tenant);
  assert.equal(stored.owner,'À attribuer');
  assert.equal(Object.hasOwn(stored,'ownerId'),false);
  const graph = await ontologySnapshot(store,user);
  assert.equal(Object.hasOwn(graph.objects.find(o => o.id===id),'ownerId'),false);
  assert.equal(assignment(graph,id),undefined);
});

test('member identity is never projected without active access to the point’s dossier',async () => {
  const {store} = fixture();
  const graph = await ontologySnapshot(store,user);
  for (const id of ['alex-b','alex-inactive']) {
    const payload = {answer:'Proposition',actions:[point('Vérifier la pièce',id)]};
    assert.throws(() => validateOntologyResult(payload,graph,{uploads:[]}),{status:403});
    store.put('points',user.tenant,'a',{id,title:'Contrôle',owner:'Alex',ownerId:id,status:'open'});
  }
  const next = await ontologySnapshot(store,user);
  for (const id of ['alex-b','alex-inactive']) {
    assert.equal(next.objects.find(o => o.kind==='point' && o.id===id).ownerId,undefined);
    assert.equal(assignment(next,id),undefined);
    assert.equal(store.get(id,'points',user.tenant).ownerId,id);
  }
});

test('losing access after preparation still blocks writes',async () => {
  const {store,members} = fixture();
  const {run} = await propose(store,[point('Nouvelle pièce','alex-2')]);
  members.find(m => m.id==='alex-2').active = false;
  const current = await ontologySnapshot(store,user);
  await assert.rejects(applyOntologyRun(store,user,run.id,current),{status:409});
  assert.deepEqual(store.list('points',user.tenant),[]);
});
