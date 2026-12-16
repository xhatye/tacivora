import test from 'node:test';
import assert from 'node:assert/strict';
import {vatChecklistTasks, vatCoverIndex, vatDateLabel} from '../src/vat-desk-model.ts';

const plan = {id:'nov', client:'atelier', campaignId:'autumn', vat:{}};
const cover = {id:'cover', planId:plan.id, client:plan.client, campaignId:plan.campaignId,
  replacementId:'camille', start:'2026-11-05', end:'2026-11-07', returnedAt:null};

test('TVA : les dates sont des jours civils, les dates manquantes restent à confirmer', () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'America/Los_Angeles';
    assert.match(vatDateLabel('2026-11-05'), /^5 nov.*2026$/);
    assert.equal(vatDateLabel(null), 'À confirmer');
    assert.equal(vatDateLabel('2026-02-29'), 'À confirmer');
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test('TVA : seul le remplacement actif prend le relais, sans supprimer les anciens journaux', () => {
  const returned = {...cover, id:'ended', returnedAt:'2026-11-05T06:00:00Z'};
  const data = {handoverPlans:[plan], vatCovers:[cover,returned]};
  const record = today => vatCoverIndex(data,today).get(plan.id);
  assert.equal(record('2026-11-04').active, undefined);
  assert.equal(record('2026-11-05').active, cover);
  assert.equal(record('2026-11-07').active, cover);
  assert.equal(record('2026-11-08').active, undefined);
  assert.deepEqual(record('2026-11-08').journal,[cover,returned]);
});

test('TVA : ne pas mélanger les remplacements de deux passations du même client', () => {
  const december = {...plan, id:'dec', campaignId:'winter'};
  const nextCover = {...cover, id:'other', campaignId:'winter', planId:'dec'};
  const index = vatCoverIndex({handoverPlans:[plan,december],vatCovers:[cover,nextCover,
    {...cover,id:'wrong-client',client:'studio'}, {...cover,id:'wrong-campaign',campaignId:'winter'},
    {...cover,id:'wrong-plan',planId:'unknown'}]}, '2026-11-05');
  assert.equal(index.size, 2);
  assert.deepEqual(index.get(plan.id).journal,[cover]);
  assert.equal(index.get(plan.id).active,cover);
  assert.equal(index.get(december.id).active,nextCover);
  assert.equal(vatCoverIndex({}).size, 0);
});

test('TVA : seules mes actions du dossier sans passation ou de la passation sélectionnée sont cochables', () => {
  const task = {client:plan.client,ownerId:'camille', campaignId:plan.campaignId};
  const dossier = {client:plan.client,ownerId:'camille'};
  const tasks = [task,dossier,{...task,campaignId:'winter'},{...task,ownerId:'lea'},{...task,client:'studio'}];
  assert.deepEqual(vatChecklistTasks({tasks,user:{id:'camille'}},plan), [task,dossier]);
});
