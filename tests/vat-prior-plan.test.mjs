import test from 'node:test';
import assert from 'node:assert/strict';
import {eligiblePriorOwner,priorVatPlans} from '../src/vat-prior-plan.ts';

const base = {tenant:'team', client:'atelier'};
const original = {
  ...base, id:'plan-dec', campaignId:'dec', ownerId:'thomas', nextAction:'Relancer Julie',
  due:'2026-12-20', blocker:'Bon de commande absent',
  vat:{period:'Décembre',deadline:'2026-12-20',missingDocuments:'Facture',cardId:'card',
    completed:true,documentStatus:'received',lastCheck:'Pointage effectué',watchPoint:'À vérifier'},
};
const card = {
  ...base,id:'card',status:'published',category:'cycle',validatorId:'lea',reviewDue:'2027-02-01',
  title:'Procédure',content:'Classer les pièces par dossier.',sourceIds:['doc'],
};
const previous = {...base,id:'dec',name:'Reprise A',created:'2026-12-01',clientIds:['atelier'],status:'clôturée'};
const target = {...previous,id:'jan',name:'Reprise B',created:'2027-01-01',status:'collecte'};
const thomas = {id:'thomas',name:'Thomas',access:['atelier']};
const source = {...base,id:'doc',status:'ready',version:1};
const state = {
  user:{role:'admin',tenant:'team'},tenant:{id:'team'},clients:[{tenant:'team',id:'atelier'}],
  campaigns:[previous,target],handoverPlans:[original],members:[thomas],cards:[card],sources:[source],
};
const list = patch=>priorVatPlans({...state,...patch},'atelier','jan','2027-01-03');

test('prior VAT plan exposes only a label, candidate ID and read-only instruction, not the old trail',()=>{
  assert.deepEqual(list({}),[{id:'plan-dec',label:'Reprise A · Décembre',ownerId:'thomas',
    instruction:{title:card.title,content:card.content}}]);
  assert.equal(list({user:{role:'manager'}}).length,1);
  assert.equal(list({user:{role:'reader'}}).length,0);
  assert.equal(list({user:{role:'contributor'}}).length,0);
});

test('requires a new plan in a separate open handover for the same visible client and tenant',()=>{
  const existing = {...original,id:'plan-jan',campaignId:'jan',vat:null};
  assert.deepEqual(list({handoverPlans:[original,existing]}),[]);
  for (const patch of [{client:'autre'},{tenant:'other'},{vat:null},{campaignId:'jan'}]) {
    assert.deepEqual(list({handoverPlans:[{...original,...patch}]}),[]);
  }
  for (const patch of [{tenant:'other'},{clientIds:['autre']},{created:'2027-02-04'}]) {
    assert.deepEqual(list({campaigns:[{...previous,...patch},target]}),[]);
  }
  for (const status of ['prête','clôturée','archivée']) {
    assert.deepEqual(list({campaigns:[previous,{...target,status}]}),[]);
  }
  assert.deepEqual(list({clients:[]}),[]);
  assert.deepEqual(list({tenant:{id:'other'}}),[]);
});

test('never offers stale, private, nonrecurring or unsupported instructions',()=>{
  for (const patch of [{client:'other'},{tenant:'other'},{invalidated:true},{status:'draft'},
    {validatorId:null},{reviewDue:'2027-01-03'},{reviewDue:''},{reviewDue:'2027-02-30'},
    {sourceVersions:{doc:2}},{sourceVersions:{}},{category:'ongoing'},{sourceIds:[]},{sourceIds:['doc','invisible']}]) {
    assert.equal(list({cards:[{...card,...patch}]})[0].instruction,undefined);
  }
  for (const patch of [{client:'other'},{tenant:'other'},{deleted:true},{status:'pending'}]) {
    assert.equal(list({sources:[{...source,...patch}]})[0].instruction,undefined);
  }
});

test('offer an explicit exact owner only from active, eligible, unambiguous participants',()=>{
  assert.equal(eligiblePriorOwner([thomas],'atelier','thomas'),thomas);
  assert.equal(eligiblePriorOwner([],'atelier','thomas'),undefined);
  for(const patch of [{id:'another'},{access:['other']},{access:undefined},{active:false}]) {
    assert.equal(eligiblePriorOwner([{...thomas,...patch}],'atelier','thomas'),undefined);
  }
  assert.equal(eligiblePriorOwner([thomas,{...thomas,id:'other'}],'atelier','thomas'),undefined);
  assert.equal(list({members:[]})[0].ownerId,undefined);
});
