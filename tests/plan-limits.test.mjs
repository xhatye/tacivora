import test from 'node:test';
import assert from 'node:assert/strict';
import {planCapacity,assertCapacity,enforceRecordCapacity,enforceMemberCapacity} from '../server/plan-limits.mjs';
const env={STRIPE_MODE:'live'};
const paid={plan:'essentiel',status:'active',paidAccess:true,mode:'live'};
test('Plans: capacities, mode isolation, unpaid subscriptions and cancellation at period end',()=>{
 const cap=planCapacity({...paid,cancelAtPeriodEnd:true},env);
 assert.equal(cap.limits.clients,150);assert.doesNotThrow(()=>assertCapacity(cap,'clients',149));
 assert.throws(()=>assertCapacity(cap,'clients',150),{status:402});
 assert.doesNotThrow(()=>assertCapacity(cap,'campaigns',1000));
 assert.equal(planCapacity({...paid,plan:'equipe'},env).limits.users,15);
 for(const row of [{...paid,status:'past_due'},{...paid,mode:'test'},{...paid,plan:'invented'},{...paid,paidAccess:false}])assert.throws(()=>assertCapacity(planCapacity(row,env),'clients',0),{status:402});
 assert.equal(planCapacity(null,env).limits.clients,3);
});
test('Record limits: enforce on create/reactivation, count active records, preserve existing editing and closure',async()=>{
 const calls=[];const db={query:async(sql,args)=>{calls.push({sql,args});if(sql.includes("kind='billing'"))return {rows:[{payload:paid}]};if(sql.startsWith('select payload'))return {rows:Array.from({length:150},()=>({payload:{status:'À compléter'}}))};return {rows:[]}}};
 await assert.rejects(enforceRecordCapacity(db,'clients','tenant-a',{status:'À compléter'},null,env),{status:402});
 assert(calls[0].sql.includes('pg_advisory_xact_lock'));assert(calls.every(c=>c.args[0]==='tenant-a'));
 await enforceRecordCapacity(db,'clients','tenant-a',{status:'À compléter'},{status:'À compléter'},env);
 await assert.rejects(enforceRecordCapacity(db,'clients','tenant-a',{status:'À compléter'},{status:'archived'},env),{status:402});
 calls.length=0;await enforceRecordCapacity(db,'campaigns','tenant-a',{status:'clôturée'},{status:'collecte'},env);assert.equal(calls.length,0);
 calls.length=0;await enforceRecordCapacity(db,'clients','tenant-a',{},null,{STRIPE_MODE:'test'});assert.equal(calls.length,0);
});
test('Seats: pending invitations reserve capacity, tenant-scoped and current recipient excluded',async()=>{
 const calls=[];let used=5;const db={query:async(sql,args)=>{calls.push({sql,args});if(sql.includes("kind='billing'"))return {rows:[{payload:paid}]};if(sql.includes('as used'))return {rows:[{used}]};return {rows:[]}}};
 await assert.rejects(enforceMemberCapacity(db,'tenant-a','colleague@example.com',env),{status:402});
 const query=calls.find(c=>c.sql.includes('as used'));assert.deepEqual(query.args,['tenant-a','colleague@example.com']);assert(query.sql.includes('i.expires>now()'));assert(query.sql.includes('not exists'));assert(query.sql.includes('lower(i.email)<>lower($2)'));
 used=4;await enforceMemberCapacity(db,'tenant-a','colleague@example.com',env);
});
