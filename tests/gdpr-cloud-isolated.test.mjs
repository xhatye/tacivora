import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {build} from 'esbuild';
import pg from 'pg';

test('RGPD : droits administrateur, export sans secrets, conservation et effacement isolés', {skip:!process.env.ISOLATED_TEST_DATABASE_URL},async()=>{
 process.env.APP_ORIGIN ||= 'http://localhost:5173';
 const root=resolve('.'),out=resolve('artifacts/compliance-2026-12-04/cloud-test-app.mjs');await mkdir(resolve(out,'..'),{recursive:true});
 await build({stdin:{contents:"export {createCloudApp} from './server/cloud-app.mjs';export {setAuditPool} from './server/cloud-store.mjs';",resolveDir:root},outfile:out,bundle:true,platform:'node',format:'esm',packages:'external',plugins:[{name:'temporary-database-test-only',setup(b){b.onLoad({filter:/[/\\]cloud-store\.mjs$/},async args=>({contents:(await readFile(args.path,'utf8'))+'\nexport function setAuditPool(value){pool=value}\n',loader:'js'}))}}]});
 const url=new URL(process.env.ISOLATED_TEST_DATABASE_URL);for(const n of ['sslmode','sslaccept','pgbouncer','connection_limit'])url.searchParams.delete(n);
 if(url.port==='6543')throw Error('Use a session connection for temporary-table tests, not transaction pooling.');
 const db=new pg.Client({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:await readFile('server/certs/supabase-ca.crt','utf8')},connectionTimeoutMillis:15000});await db.connect();let server;
 try{
  for(const name of ['tenants','members','records','invitations','rate_limits'])await db.query(`create temporary table ${name} (like tacivora_private.${name} including defaults including constraints including indexes)`);
  const prefix='gdpr-'+randomUUID(),a=prefix+'-a',b=prefix+'-b',owner=a+'-owner',reader=a+'-reader',other=b+'-owner';
  for(const id of [a,b])await db.query('insert into pg_temp.tenants(id,name) values($1,$2)',[id,id]);
  for(const [id,tenant,role] of [[owner,a,'admin'],[reader,a,'reader'],[other,b,'admin']])await db.query("insert into pg_temp.members(id,tenant,name,email,role) values($1,$2,'Fixture RGPD',$3,$4)",[id,tenant,id+'@example.invalid',role]);
  for(const [id,tenant,kind,payload] of [['doc-a',a,'sources',{text:'Consigne de test'}],['doc-b',b,'sources',{text:'Autre cabinet'}],['grant-a',a,'connection-grants',{provider:'gmail',encrypted:'test-secret-grant',scope:{labelId:'inbox'},revoked:false}],['state-a',a,'connection-states',{expires:Date.now()-2*86400000,encrypted:'test-secret-state'}],['state-b',b,'connection-states',{expires:Date.now()-2*86400000,encrypted:'other-test-state'}]])await db.query('insert into pg_temp.records(id,tenant,kind,payload) values($1,$2,$3,$4)',[id,tenant,kind,JSON.stringify(payload)]);
  const query=(sql,values)=>{
   if(sql.includes('tacivora_private.'))return db.query(sql.replaceAll('tacivora_private.','pg_temp.'),values);
   assert.match(sql,/^(?:begin|commit|rollback|select pg_advisory_xact_lock\()/i,'unexpected SQL outside temporary tables');return db.query(sql,values);
  };
  const {createCloudApp,setAuditPool}=await import(pathToFileURL(out).href);setAuditPool({query,connect:async()=>({query,release(){}})});let recent=true;
  const app=createCloudApp({authenticate:async req=>[owner,reader,other].includes(req.headers['x-qa-user'])?req.headers['x-qa-user']:null,verifyRecentAuthentication:async()=>recent});
  server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
  async function request(user,path,method='GET',body){const response=await fetch(base+'/api'+path,{method,headers:{Origin:process.env.APP_ORIGIN,...(user?{'x-qa-user':user}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {status:response.status,body:await response.json()}}
  assert.equal((await request(null,'/cabinet/export')).status,401);assert.equal((await request(reader,'/cabinet/export')).status,403);
  const exported=await request(owner,'/cabinet/export');assert.equal(exported.status,200);assert.equal(exported.body.cabinet.id,a);assert.ok(exported.body.records.every(r=>r.tenant===a));
  assert.equal(JSON.stringify(exported.body).includes('test-secret'),false);assert.equal(exported.body.records.some(r=>r.kind==='connection-states'),false);assert.equal(exported.body.records.find(r=>r.kind==='connection-grants').payload.reconnectRequired,true);assert.equal(exported.body.records.find(r=>r.id==='doc-a').payload.text,'Consigne de test');
  const second=await request(other,'/cabinet/export');assert.ok(second.body.records.every(r=>r.tenant===b));
  assert.equal((await request(reader,'/cabinet/retention')).status,403);assert.equal((await request(owner,'/cabinet/retention')).body.counts.connectionStates,1);
  assert.equal((await request(owner,'/cabinet/retention','POST',{})).status,400);recent=false;assert.equal((await request(owner,'/cabinet/retention','POST',{confirmed:true})).status,403);recent=true;
  const cleaned=await request(owner,'/cabinet/retention','POST',{confirmed:true});assert.equal(cleaned.status,200);assert.equal(cleaned.body.counts.connectionStates,1);
  assert.equal((await db.query("select count(*)::int as n from pg_temp.records where id='state-b'")).rows[0].n,1);
  assert.equal((await db.query("select payload->>'encrypted' as value from pg_temp.records where id='grant-a'")).rows[0].value,'test-secret-grant','export/cleanup do not revoke an active connection');
  const deletion={acknowledged:true,cabinetName:a};assert.equal((await request(reader,'/cabinet','DELETE',deletion)).status,403);recent=false;assert.equal((await request(owner,'/cabinet','DELETE',deletion)).status,403);recent=true;
  assert.equal((await request(owner,'/cabinet','DELETE',{...deletion,cabinetName:'wrong'})).status,400);
  const deleted=await request(owner,'/cabinet','DELETE',deletion);assert.equal(deleted.status,200);assert.equal(deleted.body.accountDeleted,false);assert.equal(deleted.body.scope,'active_cabinet_database');
  for(const table of ['records','members','invitations'])assert.equal((await db.query(`select count(*)::int as n from pg_temp.${table} where tenant=$1`,[a])).rows[0].n,0);
  assert.equal((await db.query('select count(*)::int as n from pg_temp.tenants where id=$1',[a])).rows[0].n,0);assert.equal((await db.query('select count(*)::int as n from pg_temp.tenants where id=$1',[b])).rows[0].n,1);
 }finally{if(server)await new Promise(r=>server.close(r));await db.end()}
});

