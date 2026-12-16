import test from 'node:test';
import assert from 'node:assert/strict';
import {canOfferFollowUp,coverMatchesPlan,followUpTitleMax,matchesFollowUpTask} from '../src/vat-followup-ui.ts';

const plan = {id:'plan-a',tenant:'tenant-a',client:'client-a',campaignId:'campaign-a',ownerId:'new-owner',vat:{completed:true}};
const cover = {...plan,id:'cover-a',planId:plan.id,ownerId:'previous-owner',start:'2026-12-16',returnedAt:'2026-12-15T23:30:00Z'};
const campaign = {id:'campaign-a',tenant:'tenant-a',clientIds:['client-a'],status:'collecte'};
const client = {id:plan.client,tenant:plan.tenant,status:'Actif'};
const owner = {id:'new-owner',tenant:'tenant-a',role:'contributor',access:['client-a']};
const manager = {id:'manager',tenant:'tenant-a',role:'manager',access:['client-a']};
const oldOwner = {...owner,id:'previous-owner'};

test('suivi en lecture du journal : seul le dossier, la passation et le plan exacts sont rapprochés', () => {
  assert.equal(coverMatchesPlan(cover,plan),true);
  for (const override of [{tenant:'tenant-b'},{client:'client-b'},{campaignId:'campaign-b'},{planId:'plan-b'}]) {
    assert.equal(coverMatchesPlan({...cover,...override},plan),false);
    assert.equal(canOfferFollowUp({...cover,...override},'2026-12-16',plan,campaign,client,manager,[owner]),false);
  }
});

test('suivi au retour : titulaire actuel ou responsable avec accès, jamais le lecteur ni l’ancien titulaire', () => {
  assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,campaign,client,owner,[owner]),true);
  assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,campaign,client,manager,[owner]),true);
  assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,campaign,client,{...manager,role:'admin',access:[]},[owner]),true);
  for(const user of [oldOwner,{...owner,role:'reader'},{...manager,access:[]},{...manager,tenant:'tenant-b'}])
    assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,campaign,client,user,[owner]),false);
  assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,campaign,client,manager,[]),false);
  assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,campaign,client,manager,[{...owner,access:[]}]),false);
});

test('retour annulé, en cours, invalide ou plan clôturé : aucun suivi créé', () => {
  assert.equal(canOfferFollowUp(cover,'2026-12-15',plan,campaign,client,manager,[owner]),false);
  assert.equal(canOfferFollowUp(cover,'',plan,campaign,client,manager,[owner]),false);
  assert.equal(canOfferFollowUp({...cover,returnedAt:null},'2026-12-16',plan,campaign,client,manager,[owner]),false);
  for (const status of ['clôturée','archivée','inconnue'])
    assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,{...campaign,status},client,manager,[owner]),false);
  assert.equal(canOfferFollowUp(cover,'2026-12-16',{...plan,vat:null},campaign,client,manager,[owner]),false);
  assert.equal(canOfferFollowUp(cover,'2026-12-16',plan,campaign,{...client,status:'Archivé'},manager,[owner]),false);
});

test('seule une tâche liée au même point de journal et au même plan rétablit l’état après actualisation', () => {
  const entry = {id:'entry-a'};
  const vatFollowUp = {coverId:cover.id,entryId:entry.id,planId:plan.id};
  const task = {...plan,id:'task-a',title:'Relancer le fournisseur',vatFollowUp};
  assert.equal(followUpTitleMax,300);
  assert.equal(matchesFollowUpTask(task,cover,entry),true);
  assert.equal(matchesFollowUpTask({...task,vatFollowUp:undefined},cover,entry),false);
  for(const key of ['coverId','entryId','planId'])
    assert.equal(matchesFollowUpTask({...task,vatFollowUp:{...vatFollowUp,[key]:'wrong'}},cover,entry),false);
  for(const key of ['tenant','client','campaignId'])
    assert.equal(matchesFollowUpTask({...task,[key]:'wrong'},cover,entry),false);
});
