import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import Stripe from 'stripe';
import express from 'express';
import {createSupabaseHandler} from '../server/supabase-edge.mjs';

const origin = 'https://www.tacivora.com';
const prefix = 'https://project.supabase.co/functions/v1/tacivora-api';
const region = 'eu-west-3';

async function start(t, options = {}) {
  const server = createServer(createSupabaseHandler({origin, region, ...options}));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return (target, init) => {
    const url = new URL(target);
    return fetch('http://127.0.0.1:' + server.address().port + url.pathname + url.search, init);
  };
}

test('Supabase rejects foreign origins and regions, preserves CORS, and leaves dossier authentication to Clerk', async t => {
  const invoke = await start(t);
  const path = prefix + '/api/state';
  const preflight = await invoke(path, {
    method: 'OPTIONS',
    headers: {origin, 'access-control-request-method': 'GET', 'access-control-request-headers': 'authorization'},
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
  assert.equal(preflight.headers.get('access-control-allow-credentials'), null);
  assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/);
  const foreign = await invoke(path, {headers: {origin: 'https://other.example'}});
  assert.equal(foreign.status, 403);
  assert.equal(foreign.headers.get('access-control-allow-origin'), null);
  const anonymous = await invoke(path, {headers: {origin}});
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.headers.get('cache-control'), 'no-store');
  assert.equal(anonymous.headers.get('access-control-allow-origin'), origin);
  const wrongRegion = await start(t, {region: 'us-east-1'});
  assert.equal((await wrongRegion(path + '?forceFunctionRegion=eu-west-3')).status, 503);
  assert.equal((await invoke('https://project.supabase.co/api/state')).status, 404);
});

test('Supabase forwards export bytes and queries without trusting client proxy headers', async t => {
  const bytes = Buffer.from([0x25, 0x50, 0x44, 0x46, 0, 255, 129]);
  const app = express();
  app.get('/api/clients/demo/export', (req, res) => {
    assert.equal(req.query.format, 'pdf');
    assert.equal(req.query.forceFunctionRegion, undefined);
    assert.equal(req.headers.authorization, 'Bearer clerk-fixture');
    assert.equal(req.headers['x-tacivora-client-ip'], '192.0.2.17');
    assert.equal(req.headers['x-forwarded-for'], '192.0.2.17');
    res.type('application/pdf').send(bytes);
  });
  const invoke = await start(t, {app});
  const result = await invoke(prefix + '/api/clients/demo/export?format=pdf&forceFunctionRegion=eu-west-3', {
    headers: {origin, authorization: 'Bearer clerk-fixture', 'cf-connecting-ip': '192.0.2.17', 'x-forwarded-for': '203.0.113.3'},
  });
  assert.equal(result.status, 200);
  assert.match(result.headers.get('content-type'), /application\/pdf/);
  assert.deepEqual(Buffer.from(await result.arrayBuffer()), bytes);
});

test('Supabase preserves a no-charge Stripe event signature and enforces body limits', async t => {
  const stripeEnv = {
    STRIPE_MODE: 'test', STRIPE_SECRET_KEY: 'rk_test_fixture', STRIPE_WEBHOOK_SECRET: 'whsec_fixture',
    STRIPE_PRICE_ESSENTIEL: 'price_fixture_149', STRIPE_PRICE_EQUIPE: 'price_fixture_299',
  };
  const previous = Object.fromEntries(Object.keys(stripeEnv).map(key => [key, process.env[key]]));
  Object.assign(process.env, stripeEnv);
  try {
    const invoke = await start(t);
    const body = JSON.stringify({id: 'evt_fixture', type: 'fixture.unhandled', livemode: false, data: {object: {}}});
    const stripe = new Stripe(stripeEnv.STRIPE_SECRET_KEY);
    const signature = stripe.webhooks.generateTestHeaderString({payload: body, secret: stripeEnv.STRIPE_WEBHOOK_SECRET});
    const send = raw => invoke(prefix + '/api/billing/webhook', {
      method: 'POST', headers: {'content-type': 'application/json', 'stripe-signature': signature}, body: raw,
    });
    const result = await send(body);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), {ignored: true});
    assert.equal((await send(body + ' ')).status, 400);
    assert.equal((await send('x'.repeat(512 * 1024 + 1))).status, 413);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
