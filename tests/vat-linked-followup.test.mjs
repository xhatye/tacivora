import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../server/store.mjs';
import {createApp} from '../server/app.mjs';
import {DEMO_TENANT} from '../server/seed.mjs';
import express from 'express';
import {registerHandoverRoutes,vatFollowUpWriteOptIn} from '../server/handover-routes.mjs';
import {localAdapter} from '../server/local-handover-store.mjs';
import {HandoverService} from '../src/handover-service.ts';
import {parisToday} from '../src/vat-portfolio.ts';

const CLIENT = 'dossier-fictif';
function fixture(t) {
 const db = createStore(':memory:');
 t.after(() => db.close());
 const tenant = 'cabinet-fictif';
 const add = (kind, record, client = null, id) => db.put(kind, tenant, client, record, id);
 const member = (id, role) => add('users', { name: id, role, active: true, access:[CLIENT] }, null, id);
 const manager = member('Manager', 'manager');
 const writer = member('Transmetteur', 'contributor');
 const november = member('Repreneur Novembre', 'reader');
 const december = member('Repreneur Décembre', 'reader');
 const contributor = member('Collaborateur', 'contributor');
 const service = actor => new HandoverService(localAdapter(db), actor);
 const managerSvc = service(manager);
 const campaign = (slug, reader) => add('campaigns', {
  name: 'Passation ' + slug, clientIds:[CLIENT], contributorId:writer.id, readerId:reader.id,
  validatorId:manager.id, status:'prête', due:'2026-12-31',
 }, null, slug);
 add('clients', {name:'Client fictif'}, null, CLIENT);
 const doc = add('sources', { name:'Pièces fictives', text:'Vérifier les pièces de la période.', status:'ready'}, CLIENT);
 add('cards', { title:'Collecte', category:'cycle', status:'published', sourceIds:[doc.id], content: doc.text, authorId:writer.id }, CLIENT);
 const plan = (campaign, owner) => managerSvc.savePlan(CLIENT, {
  campaignId:campaign.id, ownerId:owner.id, nextAction:'Vérifier les pièces dues', due:null,
  vat:{period:campaign.name, deadline:null, completed:false}
 });
 const receive = async (user, report) => service(user).receive(CLIENT, {
  confirmed: true, snapshot: report.snapshot,
  answers:Object.fromEntries(report.practice.map(({id}) => [id, 'Je consulte la fiche et je vérifie le tableau de toutes les pièces.']))
 });
 return {db,tenant,add,manager,writer,november,december,contributor,service,managerSvc,campaign,plan,receive};
}

test('explicit follow-up on a returned VAT entry preserves receipts through task creation and completion', async t => {
 const f = fixture(t);
 const nov = f.campaign('Novembre', f.november);
 const dec = f.campaign('Décembre', f.december);
 const novPlan = await f.plan(nov,f.november);
 await f.plan(dec,f.december);
 const novReport = () => f.service(f.november).report(CLIENT);
 const decReport = () => f.service(f.december).report(CLIENT);
 const before = await novReport();
 assert.equal((await decReport()).snapshot, before.snapshot);
 await f.receive(f.november,before);
 await f.receive(f.december,before);
 const today=parisToday();
 await f.managerSvc.scheduleVatCover(nov.id,{planIds:[novPlan.id],replacementId:f.contributor.id,start:today,end:today});
 const cover=f.db.list('vat-covers',f.tenant)[0];
 const added=await f.service(f.contributor).updateVatCover(cover.id,{action:'add',version:cover.version,text:'x'.repeat(600),done:false});
 const entry=added.entries[0];
 await assert.rejects(() => f.managerSvc.createVatFollowUp(cover.id,entry.id,{title:'Attendre la facture',confirmed:true}),{status:409});
 const returned=await f.managerSvc.updateVatCover(cover.id,{action:'return',version:added.version});
 await assert.rejects(() => f.managerSvc.createVatFollowUp(cover.id,entry.id,{title:'Attendre la facture'}),{status:400});
 await assert.rejects(() => f.managerSvc.createVatFollowUp(cover.id,entry.id,{title:' '.repeat(301),confirmed:true}),{status:400});
 await assert.rejects(() => f.service(f.november).createVatFollowUp(cover.id,entry.id,{title:'Attendre la facture',confirmed:true}),{status:403});
 await assert.rejects(() => f.service(f.contributor).createVatFollowUp(cover.id,entry.id,{title:'Attendre la facture',confirmed:true}),{status:403});
 assert.equal(f.db.list('tasks',f.tenant).length,0);

 const {task,created}=await f.managerSvc.createVatFollowUp(cover.id,entry.id,{title:'  Attendre la facture  ',confirmed:true});
 assert.equal(created,true);
 assert.equal(task.title,'Attendre la facture');
 assert.equal(task.campaignId,nov.id);
 assert.equal(task.client,CLIENT);
 assert.equal(task.ownerId,f.november.id);
 assert.equal(task.done,false);
 assert.deepEqual(task.vatFollowUp,{coverId:cover.id,entryId:entry.id,planId:novPlan.id});
 assert.equal(task.due,undefined);
 assert.equal(task.evidence,undefined);
 const retry=await f.managerSvc.createVatFollowUp(cover.id,entry.id,{title:'Titre changé dans un onglet',confirmed:true});
 assert.deepEqual(retry,{task,created:false});
 assert.equal(f.db.list('tasks',f.tenant).length,1);
 assert.equal(f.db.list('audit',f.tenant).filter(event=>event.action==='Suivi de remplacement créé').length,1);
 for(const report of [await novReport(),await decReport()]){
  assert.equal(report.ownTasksRemaining,0);
  assert.equal(report.snapshot,before.snapshot);
  assert.ok(report.receipts.every(r=>r.current));
 }
 assert.equal(await f.managerSvc.canCloseCampaign(nov), undefined);
 assert.equal(await f.managerSvc.canCloseCampaign(dec), undefined);
 // Clear only the test's fixture receipt to exercise the first acknowledgment while the assigned task remains open.
 const signed=f.db.list('handover-receipts',f.tenant).find(record=>record.authorId===f.november.id);
 f.db.delete(signed.id,'handover-receipts',f.tenant);
 const accepted=await f.receive(f.november,await novReport());
 assert.equal(accepted.snapshot,before.snapshot);
 assert.deepEqual(await f.receive(f.november,await novReport()),accepted);
 const {id,tenant,client,version,created:createdAt,updated,...payload}=task;
 f.db.update(id,'tasks',tenant,version,{...payload,done:true});
 for(const report of [await novReport(),await decReport()]) assert.equal(report.snapshot,before.snapshot);
 assert.deepEqual(f.db.get(returned.id,'vat-covers'),returned);
});

test('one dossier receipt serves both periods when the recipient is the same', async t => {
 const f=fixture(t);
 const nov=f.campaign('Novembre',f.november);
 const dec=f.campaign('Décembre',f.november);
 await f.plan(nov,f.november);
 await f.plan(dec,f.november);
 const original=(await f.service(f.november).report(CLIENT)).snapshot;
 const receipt=await f.receive(f.november,await f.service(f.november).report(CLIENT));
 assert.equal(receipt.snapshot, original);
 assert.equal(f.db.list('handover-receipts',f.tenant).length, 1);
 assert.equal(await f.managerSvc.canCloseCampaign(nov),undefined);
 assert.equal(await f.managerSvc.canCloseCampaign(dec),undefined);
 const added=f.add('tasks',{campaignId:nov.id,ownerId:f.november.id,title:'Reprendre ce point',done:false}, CLIENT);
 assert.equal((await f.service(f.november).report(CLIENT)).ownTasksRemaining,1);
 await assert.rejects(f.managerSvc.canCloseCampaign(nov),{status:409});
 await assert.rejects(f.managerSvc.canCloseCampaign(dec),{status:409});
 assert.equal(added.campaignId,nov.id);
});

test('configured non-reader can receive; other dossier receipts do not satisfy campaign close', async t => {
 const f=fixture(t);
 const campaign=f.campaign('Novembre',f.contributor);
 await f.plan(campaign,f.contributor);
 const report=await f.service(f.contributor).report(CLIENT);
 await assert.rejects(f.receive(f.manager,report),{status:403});
 const dossierReceipt=await f.receive(f.december,await f.service(f.december).report(CLIENT));
 assert.equal(dossierReceipt.authorId,f.december.id);
 await assert.rejects(f.managerSvc.canCloseCampaign(campaign),{status:409});
 const configuredReceipt=await f.receive(f.contributor,report);
 assert.equal(configuredReceipt.authorId,f.contributor.id);
 assert.equal(await f.managerSvc.canCloseCampaign(campaign),undefined);
});

test('returned note can be assigned by the current contributor and a new receipt can be confirmed while it is open', async t => {
 for(const sameReader of [true,false]){
  const f=fixture(t);
  const nov=f.campaign('Novembre',f.november);
  const dec=f.campaign('Décembre',sameReader?f.november:f.december);
  const original=await f.plan(nov,f.november);
  await f.plan(dec,f.december);
  const cover=f.add('vat-covers',{
   ownerId:f.november.id,replacementId:f.writer.id,campaignId:nov.id,planId:original.id,
   start:'2026-11-01',end:'2026-11-04',returnedAt:'2026-11-04T23:00:00Z',
   entries:[{id:'open-note',text:'Relancer',done:false},{id:'done-note',text:'Résolue',done:true}]
  },CLIENT);
  const updated=await f.managerSvc.savePlan(CLIENT,{
   campaignId:nov.id,version:original.version,ownerId:f.contributor.id,nextAction:'Vérifier les pièces dues',
  });
  assert.equal(updated.vat.period,original.vat.period);
  const before=(await f.service(f.november).report(CLIENT)).snapshot;
  const args={title:'Récupérer le justificatif',confirmed:true};
  await assert.rejects(() => f.service(f.contributor).createVatFollowUp(cover.id,'done-note',args),{status:409});
  const {task}=await f.service(f.contributor).createVatFollowUp(cover.id,'open-note',args);
  assert.equal(task.ownerId,f.contributor.id);
  const report=await f.service(f.november).report(CLIENT);
  assert.equal(report.snapshot,before);
  const first=await f.receive(f.november,report);
  const second=await f.receive(f.november,report);
  assert.deepEqual(first,second);
  if(!sameReader)await f.receive(f.december,await f.service(f.december).report(CLIENT));
  assert.equal(await f.managerSvc.canCloseCampaign(nov),undefined);
  assert.equal(await f.managerSvc.canCloseCampaign(dec),undefined);
 }
});

test('invalid or incomplete link metadata does not exclude an ordinary task from receipt', async t => {
 const f=fixture(t);
 const nov=f.campaign('Novembre',f.november);
 const plan=await f.plan(nov,f.november);
 const cover=f.add('vat-covers',{
  ownerId:f.november.id,replacementId:f.writer.id,campaignId:nov.id,planId:plan.id,
  start:'2026-11-01',end:'2026-11-04',returnedAt:'2026-11-04T23:00:00Z',
  entries:[{id:'note',text:'Relancer',done:false}]
 },CLIENT);
 const fReport=()=>f.service(f.november).report(CLIENT);
 const before=await fReport();
 await f.receive(f.november,before);
 f.add('tasks',{
  ownerId:f.november.id,title:'Tâche ordinaire',done:false,campaignId:nov.id,
  vatFollowUp:{coverId:cover.id,entryId:'note',planId:plan.id},
 },CLIENT);
 assert.equal((await fReport()).ownTasksRemaining,1);
 assert.notEqual((await fReport()).snapshot,before.snapshot);
 await assert.rejects(f.managerSvc.canCloseCampaign(nov),{status:409});
});

test('local HTTP route serializes concurrent creation and presents one completable task to the assigned member',async t=>{
 const store=createStore(':memory:');
 const server=createApp(store).listen(0,'127.0.0.1');
 t.after(async()=>{await new Promise(resolve=>server.close(resolve));store.close()});
 await new Promise(resolve=>server.once('listening',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/api';
 async function request(path,{method='GET',body,cookie}={}){
  const response=await fetch(base+path,{method,headers:{...(cookie?{cookie}:{}),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
 }
 const login=async persona=>(await request('/demo',{method:'POST',body:{persona}})).cookie;
 const [admin,owner]=[await login('user-lea'),await login('user-thomas')];
 const vat={period:'Novembre',deadline:null,completed:false};
 const plan=store.put('handover-plans',DEMO_TENANT,'client-atelier',{ownerId:'user-thomas',campaignId:'campaign-main',vat});
 const cover=store.put('vat-covers',DEMO_TENANT,'client-atelier',{
  ownerId:'user-thomas',replacementId:'user-camille',campaignId:'campaign-main',planId:plan.id,start:'2026-11-01',
  end:'2026-11-04',returnedAt:'2026-11-04T20:00:00Z',entries:[{id:'note',text:'Retour attendu',done:false}],
 });
 const post={method:'POST',body:{title:'Suivre le retour',confirmed:true},cookie:admin};
 const route='/vat-covers/'+cover.id+'/entries/note/follow-up';
 const outcomes=await Promise.all([request(route,post),request(route,post)]);
 assert.deepEqual(outcomes.map(x=>x.status),[200,200]);
 assert.deepEqual(outcomes.map(x=>x.body.created).sort(),[false,true]);
 const task=outcomes[0].body.task;
 assert.equal(outcomes[1].body.task.id,task.id);
 const state=(await request('/state',{cookie:owner})).body;
 assert.equal(state.vatFollowUpWriteEnabled,true);
 const tasks=state.tasks;
 assert.equal(tasks.filter(item=>item.id===task.id).length,1);
 assert.equal(tasks.find(item=>item.id===task.id).vatFollowUp.entryId,'note');
 const complete=await request('/tasks/'+task.id,{cookie:owner,method:'PATCH',body:{version:task.version,done:true}});
 assert.equal(complete.status,200);
 assert.equal(complete.body.done,true);
 assert.deepEqual(complete.body.vatFollowUp,task.vatFollowUp);
 assert.deepEqual(store.get(cover.id,'vat-covers'),cover);
 assert.equal(store.list('audit',DEMO_TENANT).filter(record=>record.action==='Suivi de remplacement créé').length,1);
});

test('follow-up fails closed for a cancelled cover or closed campaign and honors current dossier rights',async t=>{
 const f=fixture(t);
 const nov=f.campaign('Novembre',f.november);
 const plan=await f.plan(nov,f.contributor);
 const coverRecord={
  ownerId:f.contributor.id,replacementId:f.writer.id,campaignId:nov.id,planId:plan.id,
  start:'2026-11-01',end:'2026-11-04',returnedAt:'2026-11-01T09:00:00Z',
  entries:[{id:'note',text:'Relancer',done:false}],
 };
 const cancelled=f.add('vat-covers',{...coverRecord,returnedAt:'2026-10-31T20:00:00Z'},CLIENT);
 const returned=f.add('vat-covers',coverRecord,CLIENT);
 const args={title:'Relancer',confirmed:true};
 await assert.rejects(()=>f.managerSvc.createVatFollowUp(cancelled.id,'note',args),{status:409});
 const member={...f.contributor,access:[]};
 f.db.update(member.id,'users',f.tenant,member.version,{name:member.name,role:member.role,active:true,access:[]});
 await assert.rejects(()=>f.managerSvc.createVatFollowUp(returned.id,'note',args),{status:409});
 await assert.rejects(()=>f.service(member).createVatFollowUp(returned.id,'note',args),{status:404});
 const {id,tenant,client,version,created,updated,...campaign}=nov;
 f.db.update(id,'campaigns',tenant,version,{...campaign,status:'clôturée'});
 await assert.rejects(()=>f.managerSvc.createVatFollowUp(returned.id,'note',args),{status:409,message:/passation/});
 assert.equal(f.db.list('tasks',f.tenant).length,0);
});

test('the hosted writer requires an exact server opt-in',()=>{
 for(const value of [undefined,'','false','1','TRUE',' true ',true]) {
  assert.equal(vatFollowUpWriteOptIn({TACIVORA_VAT_FOLLOWUP_WRITE:value}),false);
 }
 assert.equal(vatFollowUpWriteOptIn({TACIVORA_VAT_FOLLOWUP_WRITE:'true'}),true);
});

test('hosted reader-only mode blocks only the new writer and keeps existing receipts valid',async t=>{
 const f=fixture(t);
 const campaign=f.campaign('Novembre',f.november);
 const plan=await f.plan(campaign,f.november);
 const before=await f.service(f.november).report(CLIENT);
 await f.receive(f.november,before);
 const cover=f.add('vat-covers',{
  ownerId:f.november.id,replacementId:f.writer.id,campaignId:campaign.id,planId:plan.id,
  start:'2026-11-01',end:'2026-11-05',returnedAt:'2026-11-05T12:00:00Z',
  entries:[{id:'existing',text:'Suivre le dossier',done:false},{id:'unwritten',text:'Relancer si besoin',done:false}],
 },CLIENT);
 const input={title:'Suivre le retour',confirmed:true};
 const prior=await f.managerSvc.createVatFollowUp(cover.id,'existing',input);
 const app=express();
 app.use(express.json());
 // Exercise the actual hosted route default with a local authorized store and no live services.
 registerHandoverRoutes(app,{work:(_req,run)=>run(localAdapter(f.db),f.manager)});
 app.use((error,_req,res,_next)=>res.status(error.status||500).json({error:error.message}));
 const server=app.listen(0,'127.0.0.1');
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 await new Promise(resolve=>server.once('listening',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/api';
 const post=path=>fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});
 for(const note of ['unwritten','existing']){
  const response=await post('/vat-covers/'+cover.id+'/entries/'+note+'/follow-up');
  assert.equal(response.status,503);
 }
 const after=await fetch(base+'/clients/'+CLIENT+'/handover').then(response=>response.json());
 assert.equal(after.snapshot,before.snapshot);
 assert.equal(after.receipts[0].current,true);
 assert.deepEqual(f.db.get(prior.task.id,'tasks'),prior.task);
 assert.equal(f.db.list('tasks',f.tenant).length,1);
 assert.equal(await f.managerSvc.canCloseCampaign(campaign),undefined);
 const ordinary=await fetch(base+'/clients/'+CLIENT+'/handover/questions',{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question:'Quel est le prochain contrôle ?'}),
 });
 assert.equal(ordinary.status,200);
 assert.equal(f.db.list('handover-questions',f.tenant).length,1);
});
