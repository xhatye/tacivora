import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createCloudApp} from '../server/cloud-app.mjs';
import {database} from '../server/cloud-store.mjs';

test('workflow partagé : plan, modèles, conflits, droits et nettoyage isolé',{skip:!process.env.POSTGRES_URL},async()=>{
 const prefix='workflow-qa-'+randomUUID(),tenants=[];
 const profiles=new Map(['owner','other','writer','reader'].map(r=>[prefix+'-'+r,{id:prefix+'-'+r,name:'Fictif '+r,email:prefix+'-'+r+'@example.invalid'}]));
 const app=createCloudApp({authenticate:async r=>profiles.has(r.headers['x-workflow-qa'])?r.headers['x-workflow-qa']:null,resolveIdentity:async id=>profiles.get(id),sendInvitation:async()=>({id:'not-sent'})});
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port+'/api';
 const req=async(role,path,method='GET',body)=>{const r=await fetch(base+path,{method,headers:{Origin:process.env.APP_ORIGIN||'https://tacivora.vercel.app',...(role?{'x-workflow-qa':prefix+'-'+role}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return{status:r.status,body:await r.json()}};
 const ok=async(...a)=>{const r=await req(...a);assert(r.status<300,JSON.stringify(r));return r.body};
 try{
  for(const role of ['owner','other'])tenants.push((await ok(role,'/onboarding/cabinet','POST',{name:'Cabinet fictif '+prefix+' '+role})).id);
  const client=await ok('owner','/clients','POST',{name:'Dossier fictif '+prefix,sector:'Test isolé'});
  const restricted=await ok('owner','/clients','POST',{name:'Dossier non attribué '+prefix,sector:'Test isolé'});
  for(const role of ['writer','reader'])await database().query('insert into tacivora_private.members(id,tenant,name,email,role,access) values($1,$2,$3,$4,$5,$6)',[prefix+'-'+role,tenants[0],'Fictif '+role,prefix+'-'+role+'@example.invalid',role==='writer'?'contributor':'reader',JSON.stringify([client.id])]);
  const campaign=await ok('owner','/campaigns','POST',{name:'Passation fictive',clientIds:[client.id],contributorId:prefix+'-writer',readerId:prefix+'-reader',validatorId:prefix+'-owner',due:'2026-12-15'});
  const path='/clients/'+client.id+'/handover-plan',body={campaignId:campaign.id,ownerId:prefix+'-reader',nextAction:'Vérifier la liste fictive des pièces',due:'2026-12-01',blocker:''};
  assert.equal((await req(null,path,'PUT',body)).status,401);
  assert.equal((await req('reader',path,'PUT',body)).status,403);
  assert.equal((await req('other',path,'PUT',body)).status,404);
  const plan=await ok('owner',path,'PUT',body);
  const readerState=await ok('reader','/state');assert.equal(readerState.handoverPlans.length,1);assert.equal(readerState.handoverPlans[0].nextAction,body.nextAction);
  assert.equal((await req('other','/state')).body.handoverPlans.length,0);
  assert.equal((await req('owner',path,'PUT',body)).status,409);
  const race=await Promise.all([req('owner',path,'PUT',{...body,version:plan.version,nextAction:'Action concurrente A'}),req('owner',path,'PUT',{...body,version:plan.version,nextAction:'Action concurrente B'})]);assert.deepEqual(race.map(x=>x.status).sort(),[200,409]);
  assert.equal((await req('owner','/clients/'+restricted.id+'/handover-plan','PUT',body)).status,404);
  const answers={context:'Julie est le contact fictif ; les pièces sont dans le dossier de test.'};
  const interview=await ok('writer','/clients/'+client.id+'/interview','PUT',{answers,templateId:'collection'});assert.equal(interview.templateId,'collection');assert.equal(interview.templateVersion,1);
  const changed=await ok('writer','/clients/'+client.id+'/interview','PUT',{answers,version:interview.version,templateId:'closing'});assert.equal(changed.answers.context,answers.context);assert.equal(changed.templateId,'closing');
  assert.equal((await req('reader','/clients/'+client.id+'/interview','PUT',{answers,templateId:'closing'})).status,403);
  assert.equal((await req('writer','/clients/'+client.id+'/interview','PUT',{answers,version:changed.version,templateId:'invented'})).status,400);
  assert.equal((await req('owner','/campaigns/'+campaign.id,'PATCH',{version:campaign.version,status:'prête'})).status,409);
 }finally{
  await new Promise(r=>server.close(r));
  for(const tenant of tenants){await database().query('delete from tacivora_private.invitations where tenant=$1',[tenant]);await database().query('delete from tacivora_private.records where tenant=$1',[tenant]);await database().query('delete from tacivora_private.members where tenant=$1',[tenant]);await database().query('delete from tacivora_private.tenants where id=$1 and name like $2',[tenant,'Cabinet fictif '+prefix+'%']);}
  assert.equal((await database().query('select id from tacivora_private.tenants where id=any($1::text[])',[tenants])).rowCount,0);
 }
});
