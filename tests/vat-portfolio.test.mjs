import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createApp} from '../server/app.mjs';
import {createStore} from '../server/store.mjs';
import {readSheet} from 'read-excel-file/node';
import {HandoverService} from '../server/generated/handover-service.mjs';
import {parisToday} from '../src/vat-portfolio.ts';

async function withCabinet(run) {
  const store = createStore(':memory:');
  const server = createApp(store).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  async function call(path, method='GET', body, cookie='') {
    const response = await fetch(base + path, {
      method, headers:{cookie, ...(body ? {'content-type':'application/json'} : {})},
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status:response.status, body:await response.json(), cookie:response.headers.get('set-cookie')?.split(';')[0] };
  }
  const session = async persona => {
    const {cookie} = await call('/demo','POST',{persona});
    return (path, method, body) => call(path,method,body,cookie);
  };
  try { await run({store,admin:await session('user-lea'),reader:await session('user-thomas'),writer:await session('user-camille'),call}); }
  finally { await new Promise(resolve => server.close(resolve));store.close(); }
}

test('portefeuille TVA : modèle Excel lisible, import atomique et rapprochement sans écrasement', async () => {
  const [headers, first, second] = await readSheet(fileURLToPath(new URL('../public/examples/portefeuille-tva.xlsx',import.meta.url)));
  assert.equal(headers[0], 'Référence dossier');
  assert.equal(first[0], 'EX-TVA-01');
  assert.equal(second[0], 'EX-TVA-02');
  await withCabinet(async ({admin,reader,call}) => {
    const before = (await admin('/state')).body;
    const row = {line:2, reference:'CSV-001', name:'Client fictif importé', responsible:'', period:'Novembre',
      deadline:'2026-11-30', action:'Relancer Julie', documents:'Facture', lastCheck:'État des règlements'};
    const payload = {dataScope:'fictional', importId:crypto.randomUUID(), rows:[row], name:'Portefeuille fictif', due:'2026-11-25'};
    assert.equal((await call('/vat/portfolio-import','POST',payload)).status,401);
    assert.equal((await reader('/vat/portfolio-import','POST',payload)).status,403);
    assert.equal((await admin('/vat/portfolio-import','POST',{...payload,dataScope:'real'})).status,403);
    assert.equal((await admin('/vat/portfolio-import','POST',{...payload,rows:[row,{...row,line:3,reference:'csv-001'}]})).status,400);
    assert.equal((await admin('/vat/portfolio-import','POST',{...payload,rows:[row,{...row,line:3,reference:'CSV-002',deadline:'2026-02-31'}]})).status,400);
    assert.equal((await admin('/state')).body.clients.length,before.clients.length);
    const imported = await admin('/vat/portfolio-import','POST',payload);
    assert.equal(imported.status,200,JSON.stringify(imported.body));
    assert.equal(imported.body.created,1);
    const replay = await admin('/vat/portfolio-import','POST',payload);
    assert.equal(replay.body.campaignId,imported.body.campaignId);
    assert.equal(replay.body.unchanged,1);
    await admin('/vat/portfolio-import','POST',{...payload,rows:[{...row,action:'Action différente',deadline:'2026-12-01'}]});
    const after=(await admin('/state')).body;
    const client=after.clients.find(item=>item.reference===row.reference);
    const plan=after.handoverPlans.find(item=>item.client===client.id);
    assert.equal(plan.vat.deadline,row.deadline);
    assert.equal(plan.nextAction,row.action);
    assert.ok(!(await reader('/state')).body.clients.some(item=>item.id===client.id));
  });
});

test('portefeuille TVA : une période incompatible bloque tout le lot avant la première écriture', async () => {
  const rows = [
    {line:2, reference:'NEW', name:'Nouveau', responsible:'', period:'Décembre 2026', deadline:'', action:'', documents:'', lastCheck:''},
    {line:9, reference:'abc', name:'Existant', responsible:'', period:'Décembre 2026', deadline:'2027-01-20',
      action:'Vérifier décembre', documents:'Factures de décembre', lastCheck:''},
  ];
  const fixture = {
    campaigns:[{id:'c', clientIds:['x'], status:'collecte', portfolioImportId:crypto.randomUUID()}],
    clients:[{id:'x', reference:'ABC', dataScope:'fictional'}],
    'handover-plans':[{id:'p', client:'x', campaignId:'c', version:1, vat:{period:'Novembre 2026',deadline:null,completed:false}}],
  };
  const noWrite = async () => assert.fail('Aucune écriture autorisée avant validation des périodes.');
  const service = new HandoverService({list:async kind=>fixture[kind],put:noWrite,update:noWrite,grantNewClient:noWrite,audit:noWrite},
    {id:'admin',tenant:'demo',role:'admin'});
  for (const target of [{campaignId:'c'}, {importId:fixture.campaigns[0].portfolioImportId}]) {
    await assert.rejects(service.importVatPortfolio({dataScope:'fictional', rows, ...target}),
      {status:409, message:/Ligne 9 : .*période TVA.*passation/i});
  }
});

test('portefeuille TVA : compléter une période vide, rejouer et changer de passation sans mélanger les mois', async () => {
  await withCabinet(async ({admin}) => {
    const row = {line:2, reference:'CAL-1', name:'Calendrier fictif', responsible:'', period:'', deadline:'', action:'', documents:'', lastCheck:''};
    const payload = {dataScope:'fictional', importId:crypto.randomUUID(), name:'Suivi', due:'2026-12-14'};
    const send = (period, id=payload.importId) => admin('/vat/portfolio-import','POST',{...payload, importId:id, rows:[{...row,period}]});
    const first = await send('');
    assert.equal(first.status,200);
    assert.equal((await send('Décembre 2026')).body.updated,1);
    assert.equal((await send('DECEMBRE   2026')).body.unchanged,1);
    assert.equal((await send('')).body.unchanged,1);
    assert.equal((await send('Décembre 2027')).status,409);
    const second = await send('Janvier 2027',crypto.randomUUID());
    assert.equal(second.status,200);
    const plans=(await admin('/state')).body.handoverPlans;
    assert.equal(plans.find(plan=>plan.campaignId===first.body.campaignId).vat.period,'Décembre 2026');
    assert.equal(plans.find(plan=>plan.campaignId===second.body.campaignId).vat.period,'Janvier 2027');
  });
});

test('remplacement TVA : accès préexistants, période, journal et titulaire inchangé', async () => {
  await withCabinet(async ({admin,reader,writer}) => {
    const state=(await admin('/state')).body;
    const readerState=(await reader('/state')).body;
    const writerState=(await writer('/state')).body;
    const campaign=state.campaigns.find(campaign=>campaign.status==='collecte'&&campaign.clientIds.some(id=>readerState.clients.some(client=>client.id===id)));
    const clientId=campaign.clientIds.find(id=>readerState.clients.some(client=>client.id===id));
    const planResponse=await admin('/clients/'+clientId+'/handover-plan','PUT',{
      ownerId:state.user.id,campaignId:campaign.id,
      ...(state.handoverPlans.find(item=>item.client===clientId&&item.campaignId===campaign.id)?.version
        ? {version:state.handoverPlans.find(item=>item.client===clientId&&item.campaignId===campaign.id).version}:{}),
      vat:{period:'Novembre',deadline:null,missingDocuments:'',lastCheck:'',cardId:null,completed:false},
    });
    assert.equal(planResponse.status,200,JSON.stringify(planResponse.body));
    const plan=planResponse.body;
    const start=parisToday();
    const body={start,end:start,planIds:[plan.id],replacementId:readerState.user.id};
    const url='/campaigns/'+campaign.id+'/vat-covers';
    assert.equal((await reader(url,'POST',body)).status,403);
    assert.equal((await admin(url,'POST',{...body,replacementId:state.user.id})).status,400);
    assert.equal((await admin(url,'POST',body)).body.scheduled,1);
    assert.equal((await admin(url,'POST',body)).body.scheduled,0);
    const cover=(await reader('/state')).body.vatCovers.find(item=>item.planId===plan.id);
    const route='/vat-covers/'+cover.id;
    assert.equal((await writer(route,'PATCH',{action:'add',version:cover.version,text:'Une note',done:false})).status,
      writerState.clients.some(client=>client.id===clientId)?403:404);
    const observed = await reader(route,'PATCH',{action:'acknowledge',version:cover.version});
    assert.ok(observed.body.acknowledgedAt);
    const added = await reader(route,'PATCH',{action:'add',version:observed.body.version,text:'Attendre le justificatif.',done:false});
    assert.equal(added.body.entries.length,1);
    assert.equal((await reader(route,'PATCH',{action:'return',version:added.body.version})).status,403);
    const returned = await admin(route,'PATCH',{action:'return',version:added.body.version});
    assert.ok(returned.body.returnedAt);
    assert.equal(returned.body.entries[0].done,false);
    assert.equal((await admin('/state')).body.handoverPlans.find(item=>item.id===plan.id).ownerId,state.user.id);
    assert.equal((await reader(route,'PATCH',{action:'add',version:returned.body.version,text:'Trop tard',done:true})).status,409);
  });
});
