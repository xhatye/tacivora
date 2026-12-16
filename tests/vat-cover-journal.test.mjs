import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';

async function loadJournal() {
  // Keep the temporary module under the project so it resolves the same React as the renderer.
  const dir = await mkdtemp(resolve('.vat-cover-test-'));
  try {
    const output = join(dir, 'journal.mjs');
    await build({
      entryPoints: ['src/VatContinuity.tsx'], outfile: output, bundle: true,
      platform: 'node', format: 'esm', jsx: 'automatic', packages: 'external',
      define: {'window.location.pathname': '"/demo"', 'import.meta.env': '{}'},
      loader: {'.css': 'empty'},
    });
    return await import(pathToFileURL(output).href);
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
}
const {CoverJournal} = await loadJournal();

function journal(done, overrides = {}, userRole = 'reader', tasks = [], capability = {}) {
  const plan = {id:'plan',tenant:'tenant',client:'client',campaignId:'campaign',ownerId:'owner',vat:{completed:false}};
  const campaign = {id:'campaign',tenant:'tenant',clientIds:['client'],status:'collecte'};
  const cover = {
    id: 'cover', ownerId: 'owner', replacementId: 'temp',
    tenant:plan.tenant,client:plan.client,campaignId:plan.campaignId,planId:plan.id,
    start: '2026-11-01', end: '2026-11-05', returnedAt: '2026-11-05T16:00:00Z',
    entries: done.map((value, i) => ({
      id: String(i), done: value, text: 'Démarche ' + i,
      author: 'Ana', at: '2026-11-04T12:00:00Z',
    })),
    ...overrides,
  };
  return renderToStaticMarkup(createElement(CoverJournal, {
    covers: [cover], members: [{id: 'temp', name: 'Ana'},{id:'owner',name:'Léa',role:'contributor'}], client: {id:'client',tenant:'tenant',status:'Actif'},
    user: {id: 'owner', role: userRole}, voiceEnabled: false, plan, campaign, tasks,
    ...capability,
    mutate: () => assert.fail('Rendering the journal must never write'),
  }));
}

test('returned journal reveals only unfinished items and stays read-only for a reader', () => {
  for (const [flags, label] of [
    [[false, true], '1 point à reprendre au retour'],
    [[false, true, false], '2 points à reprendre au retour'],
  ]) {
    const html = journal(flags);
    assert.match(html, /<details [^>]*\bopen[ =>]/);
    const summary = html.match(/<summary>(.*?)<\/summary>/s)?.[1] || '';
    assert.ok(summary.includes(label));
    assert.match(summary, /Retour confirmé/);
    assert.doesNotMatch(html, /<button|<form|<textarea/);
  }
});

test('an authorized owner gets exactly one action per open, unlinked note without creating a task on render', () => {
  const enabled = {followUpWriteEnabled:true};
  const before = journal([false,true],{},'contributor',[],enabled);
  assert.equal((before.match(/Créer une tâche de suivi/g)||[]).length,1);
  assert.doesNotMatch(before,/<form|<dialog|<textarea/);
  const task = {tenant:'tenant',client:'client',campaignId:'campaign',done:false,
    vatFollowUp:{planId:'plan',coverId:'cover',entryId:'0'}};
  const after = journal([false,true],{},'contributor',[task],enabled);
  assert.match(after,/Suivi créé/);
  assert.doesNotMatch(after,/Créer une tâche de suivi/);
  assert.match(journal([false,true],{},'contributor',[{...task,done:true}],enabled),/Suivi terminé/);
  assert.doesNotMatch(journal([false],{start:'2026-11-10',end:'2026-11-11'},'contributor',[],enabled),/Créer une tâche de suivi/);
  assert.doesNotMatch(journal([false],{planId:'other-plan'},'contributor',[],enabled),/Démarche|Remplacements/);
});

test('a missing, false, or non-boolean follow-up capability means read-only and preserves existing task status', () => {
  const linked = {tenant:'tenant',client:'client',campaignId:'campaign',done:false,
    vatFollowUp:{planId:'plan',coverId:'cover',entryId:'0'}};
  for (const capability of [{}, {followUpWriteEnabled:false}, {followUpWriteEnabled:'true'}, {followUpWriteEnabled:1}]) {
    const html = journal([false,false],{},'manager',[linked],capability);
    assert.match(html,/Démarche 0/);
    assert.match(html,/Démarche 1/);
    assert.match(html,/Suivi créé/);
    assert.doesNotMatch(html,/Créer une tâche de suivi|<form|<dialog/);
    assert.match(journal([false,false],{},'manager',[{...linked,done:true}],capability),/Suivi terminé/);
  }
});

test('finished, empty and cancelled journals remain folded without a pending count', () => {
  for (const html of [journal([true]), journal([]), journal([], {start:'2026-11-10', end:'2026-11-11'})]) {
    assert.doesNotMatch(html, /<details [^>]*\bopen[ =>]|à reprendre au retour|<button|<form/);
  }
});

test('cover days and the return status follow Paris even when viewed in California', () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'America/Los_Angeles';
    const html = journal([], {
      start: '2026-12-01', end: '2026-12-05', returnedAt: '2026-11-30T23:30:00Z',
      entries: [{id: '1', done: false, text: 'Relancer', author: 'Ana', at: '2026-11-30T23:05:00Z'}],
    });
    assert.match(html, /Du 1 déc\. 2026 au 5 déc\. 2026/);
    assert.match(html, /Ana · 1 déc\. 2026/);
    assert.match(html, /Retour confirmé/);
    assert.doesNotMatch(html, /Annulé/);
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
