import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {database} from '../server/cloud-store.mjs';
import {maintainTenant,cleanExpiredCounters} from '../server/retention.mjs';

test('conservation : nettoyage limité au cabinet, aux traces expirées et sans perte métier',{skip:!process.env.POSTGRES_URL},async()=>{
 const db=await database().connect(),a=randomUUID(),b=randomUUID(),keys=[randomUUID(),randomUUID(),randomUUID()];
 try{await db.query('begin');for(const id of [a,b]){
  await db.query('insert into tacivora_private.tenants(id,name) values($1,$2)',[id,'QA conservation fictive']);
  for(const [kind,days] of [['audit',181],['audit',2],['sources',400],['ai-runs',400]])await db.query("insert into tacivora_private.records(id,tenant,kind,payload,created) values($1,$2,$3,'{}',now()-($4||' days')::interval)",[randomUUID(),id,kind,days]);
  for(const days of [31,2])await db.query("insert into tacivora_private.invitations(id,tenant,email,role,token_hash,expires,created_by) values($1,$2,'qa@example.invalid','reader',$3,now()-($4||' days')::interval,'qa')",[randomUUID(),id,randomUUID(),days]);
 }
 const preview=await maintainTenant(db,a);assert.deepEqual(preview.counts,{invitations:1,audit:1,connectionStates:0});assert.equal(preview.mode,'preview');
 assert.deepEqual((await maintainTenant(db,a)).counts,preview.counts);
 await maintainTenant(db,a,{apply:true});assert.deepEqual((await maintainTenant(db,a)).counts,{invitations:0,audit:0,connectionStates:0});assert.deepEqual((await maintainTenant(db,b)).counts,preview.counts);
 assert.equal((await db.query("select count(*)::int as n from tacivora_private.records where tenant=$1 and kind in ('sources','ai-runs')",[a])).rows[0].n,2);
 assert.equal((await db.query('select count(*)::int as n from tacivora_private.invitations where tenant=$1',[a])).rows[0].n,1);
 for(const [i,days] of [8,2,-40].entries())await db.query("insert into tacivora_private.rate_limits(key,count,expires) values($1,49,now()-($2||' days')::interval)",[keys[i],days]);
 await cleanExpiredCounters(db);
 const counters=(await db.query('select key,count from tacivora_private.rate_limits where key=any($1::text[])',[keys])).rows;
 assert.deepEqual(counters.map(c=>c.key).sort(),keys.slice(1).sort());
 assert.ok(counters.every(c=>c.count===49));
 }finally{await db.query('rollback');db.release();await database().end()}
});
