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

function journal(done, overrides = {}) {
  const cover = {
    id: 'cover', ownerId: 'owner', replacementId: 'temp',
    start: '2026-11-01', end: '2026-11-05', returnedAt: '2026-11-05T16:00:00Z',
    entries: done.map((value, i) => ({
      id: String(i), done: value, text: 'Démarche ' + i,
      author: 'Ana', at: '2026-11-04T12:00:00Z',
    })),
    ...overrides,
  };
  return renderToStaticMarkup(createElement(CoverJournal, {
    covers: [cover], members: [{id: 'temp', name: 'Ana'}], clientId: 'client',
    user: {id: 'owner', role: 'manager'}, voiceEnabled: false,
    mutate: () => assert.fail('Rendering the journal must never write'),
  }));
}

test('returned journal reveals only unfinished items in its summary and stays read-only', () => {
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
