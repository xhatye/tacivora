import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {buildPricing} from './build.mjs';

const files = await buildPricing();
const digests = {
  'tarifs.html': '6bb64da1871fe69500e9d0489292b76daad3d7ece3511e1fe76cd16ce782946f',
  'abonnements-151226.js': 'c7f671b87f2747f3edfbdd75ec199f89753ff9e0e388c06094060a536ee2a28f',
  'pricing-offers-2e3df77a13.css': 'a288eb86c8565a59670deab8c15bbbfa609f95f31ab6580a47d155d924160da5',
};

test('rebuilds the exact three active Pages pricing files', () => {
  assert.deepEqual(Object.keys(files).sort(), Object.keys(digests).sort());
  for (const [name, digest] of Object.entries(digests)) {
    assert.equal(createHash('sha256').update(files[name]).digest('hex'), digest, name);
  }
});

test('public pricing starts monthly and offers annual only when enabled; no retired Pack', () => {
  const js = files['abonnements-151226.js'];
  const layouts = JSON.parse(js.split('\n')[0].slice('const layouts='.length, -1));
  assert.equal(layouts.length, 2);
  assert.ok(files['tarifs.html'].includes(layouts[0]));
  assert.doesNotMatch(layouts[0], /Abonnement annuel/);
  assert.match(layouts[1], /Abonnement annuel/);
  assert.match(js, /current=value\.annual===true\?1:0/);
  for (const html of layouts) {
    assert.match(html, /retour=offre-cabinet/);
    assert.match(html, /retour=offre-equipe/);
    assert.doesNotMatch(html, /Passation Pack|Pack passation|offre-pack|audit-rate-pack/);
  }
});
