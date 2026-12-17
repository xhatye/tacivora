import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOntologyRun, ontologyInput, ontologySnapshot, saveOntologyRun, validateOntologyResult,
} from '../shared/handover-ontology.mjs';

const actor = {id:'lea', tenant:'cabinet', role:'admin', active:true};
const current = {due:'2026-12-18', blocker:'RIB manquant'};
const change = {
  type:'update_handover_plan', clientId:'a', campaignId:'reprise',
  ownerId:actor.id, content:'Relancer le client',
};

function fixture() {
  const rows = [];
  const store = {
    list: async (kind,tenant) => rows.filter(row => row.kind===kind && row.tenant===tenant),
    get: async (id,kind,tenant) => rows.find(row => row.id===id && row.kind===kind && row.tenant===tenant),
    member: async id => id===actor.id ? actor : null,
    portfolioMembers: async () => [actor],
    put(kind,tenant,client,fields) {
      const row = {id:crypto.randomUUID(),kind,tenant,client,version:1,...fields};
      rows.push(row);
      return row;
    },
    update(row,version,fields) {
      assert.equal(version,row.version);
      return Object.assign(row,fields,{version:version+1});
    },
    audit: async () => {},
  };
  for (const id of ['a','b']) store.put('clients',actor.tenant,null,{id});
  for (const id of ['autre','reprise']) {
    store.put('campaigns',actor.tenant,null,{id,status:'collecte',clientIds:['a','b']});
  }
  const plan = (client,campaignId,fields) => store.put('handover-plans',actor.tenant,client,{
    campaignId, ownerId:actor.id, nextAction:'Contrôler les pièces', ...fields,
  });
  // Neither dossier nor campaign alone uniquely identifies the current plan.
  const otherCampaign = plan('a','autre',{due:'2026-12-01',blocker:'Bilan'});
  const otherClient = plan('b','reprise',{due:'2026-12-02',blocker:'Bulletins'});
  const target = plan('a','reprise',current);
  return {store,otherCampaign,otherClient,target};
}

function propose(snapshot,fields) {
  return validateOntologyResult(
    {answer:'Proposition',actions:[{...change,...fields}]},snapshot,{uploads:[]},
  ).actions[0];
}

test('AI edits preserve existing plan fields when a model supplies no replacement',async () => {
  const {store} = fixture();
  const snapshot = await ontologySnapshot(store,actor);
  for (const fields of [{},{due:null,blocker:null},{due:'',blocker:''},{due:'  ',blocker:'  '}]) {
    const action = propose(snapshot,fields);
    assert.equal(action.due,current.due);
    assert.equal(action.blocker,current.blocker);
  }
});

test('the approved edit only changes the next step in the matching dossier and handover',async () => {
  const {store,target,otherClient,otherCampaign} = fixture();
  const input = ontologyInput({question:'Modifie uniquement la prochaine action.'});
  const snapshot = await ontologySnapshot(store,actor);
  const result = validateOntologyResult(
    {answer:'Proposition',actions:[{...change,due:null,blocker:''}]},snapshot,input,
  );
  const run = await saveOntologyRun(store,actor,snapshot,input,result);
  assert.equal(target.version,1);
  await applyOntologyRun(store,actor,run.id,await ontologySnapshot(store,actor));
  assert.equal(target.nextAction,change.content);
  assert.equal(target.due,current.due);
  assert.equal(target.blocker,current.blocker);
  assert.equal(target.version,2);
  assert.equal(otherClient.version,1);
  assert.equal(otherCampaign.version,1);
});

test('a new deadline or blocker replaces just that field, and invalid values still fail',async () => {
  const {store} = fixture();
  const snapshot = await ontologySnapshot(store,actor);
  const dateEdit = propose(snapshot,{due:'2026-12-20'});
  assert.equal(dateEdit.due,'2026-12-20');
  assert.equal(dateEdit.blocker,current.blocker);
  const blockerEdit = propose(snapshot,{blocker:'Mandat à signer'});
  assert.equal(blockerEdit.blocker,'Mandat à signer');
  assert.equal(blockerEdit.due,current.due);
  assert.throws(() => propose(snapshot,{due:'2026-02-30'}),/Date invalide/);
  assert.throws(() => propose(snapshot,{blocker:false}),/Blocage invalide/);
});

test('a first plan never inherits another handover’s values',async () => {
  const {store} = fixture();
  const snapshot = await ontologySnapshot(store,actor);
  const action = propose(snapshot,{clientId:'b',campaignId:'autre'});
  assert.equal(action.due,null);
  assert.equal(action.blocker,'');
});

test('a plan created alongside a handover starts without a deadline or blocker',async () => {
  const {store} = fixture();
  const snapshot = await ontologySnapshot(store,actor);
  snapshot.objects.push({kind:'member',id:'tom',role:'reader',access:['a']});
  const {actions} = validateOntologyResult({answer:'Proposition',actions:[
    {type:'prepare_handover',clientId:'a',clientIds:['a'],title:'TVA',readerId:'tom',contributorId:actor.id},
    {...change,campaignId:'@new'},
  ]},snapshot,{uploads:[]});
  assert.equal(actions[1].due,null);
  assert.equal(actions[1].blocker,'');
});

test('a concurrent blocker change still requires a fresh proposal before saving',async () => {
  const {store,target} = fixture();
  const snapshot = await ontologySnapshot(store,actor);
  const input = ontologyInput({question:'Modifie la prochaine action.'});
  const result = validateOntologyResult({answer:'Proposition',actions:[change]},snapshot,input);
  const run = await saveOntologyRun(store,actor,snapshot,input,result);
  store.update(target,1,{blocker:'Attestation manquante'});
  await assert.rejects(applyOntologyRun(store,actor,run.id,await ontologySnapshot(store,actor)),{status:409});
  assert.equal(target.blocker,'Attestation manquante');
  assert.equal(target.nextAction,'Contrôler les pièces');
});

test('a pending old approval cannot silently change before another action is saved',async () => {
  const {store,target} = fixture();
  const input = ontologyInput({question:'Prépare une action et une modification de reprise.'});
  const snapshot = await ontologySnapshot(store,actor);
  const result = validateOntologyResult({answer:'Proposition',actions:[
    {type:'create_task',clientId:'a',ownerId:actor.id,title:'Vérifier le mandat'},
    change,
  ]},snapshot,input);
  result.actions[1] = {...result.actions[1],due:null,blocker:''};
  const run = await saveOntologyRun(store,actor,snapshot,input,result);
  await assert.rejects(applyOntologyRun(store,actor,run.id,snapshot),{status:409,message:/nouvelle préparation/});
  assert.deepEqual(await store.list('tasks',actor.tenant),[]);
  assert.equal(target.version,1);
  assert.equal(target.due,current.due);
  assert.equal(target.blocker,current.blocker);
});
