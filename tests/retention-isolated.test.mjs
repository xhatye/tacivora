import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {readFileSync} from 'node:fs';
import {maintainTenant,cleanExpiredCounters,cleanExpiredConnectionStates} from '../server/retention.mjs';

// Every data operation is redirected to session-local temporary tables.
// No existing tenant, record, invitation or counter can be changed by this test.
test('PostgreSQL réel : conservation isolée dans des tables temporaires', {skip:!process.env.ISOLATED_TEST_DATABASE_URL},async()=>{
 const connectionString=new URL(process.env.ISOLATED_TEST_DATABASE_URL);
 if(connectionString.port==='6543')throw Error('Use a session connection for temporary-table tests, not transaction pooling.');
 for(const name of ['sslmode','sslaccept','pgbouncer','connection_limit'])connectionString.searchParams.delete(name);
 const db=new pg.Client({connectionString:connectionString.toString(),ssl:{rejectUnauthorized:true,ca:readFileSync(new URL('../server/certs/supabase-ca.crt',import.meta.url),'utf8')},connectionTimeoutMillis:15000});
 await db.connect();
 try{
  for(const name of ['records','invitations','rate_limits'])await db.query(`create temporary table ${name} (like tacivora_private.${name} including defaults including constraints)`);
  const isolated={query:(sql,values)=>{assert.match(sql,/tacivora_private\./);return db.query(sql.replaceAll('tacivora_private.','pg_temp.'),values)}};
  await db.query("insert into pg_temp.records(id,tenant,kind,payload,created) values ('old-a','a','audit','{}',now()-interval '181 days'),('new-a','a','audit','{}',now()),('old-b','b','audit','{}',now()-interval '181 days'),('source-a','a','sources','{}',now()-interval '400 days'),('quota-a','a','ai-runs','{}',now()-interval '400 days')");
  await db.query("insert into pg_temp.invitations(id,tenant,email,role,token_hash,expires,created_by) values('expired-a','a','qa@example.invalid','reader','qa-one',now()-interval '31 days','qa'),('recent-a','a','qa@example.invalid','reader','qa-two',now()-interval '2 days','qa'),('expired-b','b','qa@example.invalid','reader','qa-three',now()-interval '31 days','qa')");
  assert.deepEqual((await maintainTenant(isolated,'a')).counts,{invitations:1,audit:1,connectionStates:0});
  assert.deepEqual((await maintainTenant(isolated,'a')).counts,{invitations:1,audit:1,connectionStates:0},'preview is read-only');
  assert.deepEqual((await maintainTenant(isolated,'a',{apply:true})).counts,{invitations:1,audit:1,connectionStates:0});
  assert.deepEqual((await maintainTenant(isolated,'a')).counts,{invitations:0,audit:0,connectionStates:0});
  assert.deepEqual((await maintainTenant(isolated,'b')).counts,{invitations:1,audit:1,connectionStates:0},'other cabinet remains intact');
  assert.equal((await db.query("select count(*)::int as n from pg_temp.records where kind in ('sources','ai-runs')")).rows[0].n,2);
  await db.query("insert into pg_temp.rate_limits(key,count,expires) values('old',1,now()-interval '8 days'),('recent',2,now()-interval '2 days'),('active',3,now()+interval '30 days')");
  assert.equal((await cleanExpiredCounters(isolated)).expiredCounters,1);
  assert.deepEqual((await db.query('select key from pg_temp.rate_limits order by key')).rows.map(x=>x.key),['active','recent']);
  const states=[['expired-a','a',Date.now()-2*86400000],['recent-a','a',Date.now()-60000],['active-a','a',Date.now()+600000],['expired-b','b',Date.now()-2*86400000],['malformed-a','a','invalid']];
  for(const [id,tenant,expires] of states)await db.query("insert into pg_temp.records(id,tenant,kind,payload,created) values($1,$2,'connection-states',$3,now()-interval '3 days')",[id,tenant,JSON.stringify({expires,encrypted:'fixture-only'})]);
  await db.query("insert into pg_temp.records(id,tenant,kind,payload,created) values('grant','a','connection-grants','{\"expires\":0,\"encrypted\":\"fixture-only\"}',now()-interval '3 days')");
  assert.equal((await maintainTenant(isolated,'a')).counts.connectionStates,2);
  assert.equal((await maintainTenant(isolated,'a',{apply:true})).counts.connectionStates,2);
  assert.equal((await maintainTenant(isolated,'b')).counts.connectionStates,1);
  assert.equal((await cleanExpiredConnectionStates(isolated)).expiredConnectionStates,1);
  assert.deepEqual((await db.query("select id from pg_temp.records where kind in ('connection-states','connection-grants') order by id")).rows.map(x=>x.id),['active-a','grant','recent-a']);
 }finally{await db.end()}
});
