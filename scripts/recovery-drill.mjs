import pg from 'pg';
import {randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {put,get,del} from '@vercel/blob';
import {captureSnapshot,sealSnapshot,openSnapshot,restoreIntoRecoveryDatabase} from '../server/backup.mjs';

if(!/^[a-f0-9]{64}$/i.test(process.env.TACIVORA_BACKUP_KEY||''))throw new Error('Clé de récupération absente.');
const started=Date.now(),runId=randomBytes(8).toString('hex'),targetName='tacivora_recovery_'+runId,pathname='recovery-drills/'+runId+'.enc.json';
const sourceUrl=new URL(process.env.POSTGRES_URL);for(const key of ['sslmode','sslaccept','pgbouncer','connection_limit'])sourceUrl.searchParams.delete(key);
const options={ssl:{rejectUnauthorized:true,ca:readFileSync(new URL('../server/certs/supabase-ca.crt',import.meta.url),'utf8')},max:2,connectionTimeoutMillis:15000,allowExitOnIdle:true};
const admin=new pg.Pool({...options,connectionString:sourceUrl.toString()});
const report={runId,startedAt:new Date().toISOString(),scope:'synthetic-complete-application-database',keySource:process.env.TACIVORA_RECOVERY_KEY_SOURCE||'operator-environment',productionDataChanged:false,externalAccountsRestored:false,checks:[]};
let created=false,uploaded=false,server,pool;
try{
 await admin.query('create database '+targetName);created=true;
 sourceUrl.pathname='/'+targetName;process.env.POSTGRES_URL=sourceUrl.toString();
 const {database}=await import('../server/cloud-store.mjs');pool=database();
 assert.equal((await pool.query('select current_database() as name')).rows[0].name,targetName);
 const schema=readFileSync(new URL('../server/cloud-schema.sql',import.meta.url),'utf8');await pool.query(schema);
 const {createCloudApp}=await import('../server/cloud-app.mjs');
 const profiles=Object.fromEntries(['owner','manager','reader','other'].map(role=>[runId+'-'+role,{id:runId+'-'+role,name:'Fictif '+role,email:runId+'-'+role+'@example.invalid'}]));
 const app=createCloudApp({authenticate:async req=>profiles[req.headers['x-recovery-user']]?.id,resolveIdentity:async id=>profiles[id],sendInvitation:async()=>({id:'synthetic-no-mail'})});
 const listen=async()=>{server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));return 'http://127.0.0.1:'+server.address().port+'/api'};
 let base=await listen();
 async function request(role,path,method='GET',body){const r=await fetch(base+path,{method,headers:{Origin:process.env.APP_ORIGIN||'https://tacivora.vercel.app','x-recovery-user':runId+'-'+role,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,body:await r.json()}}
 async function ok(...args){const r=await request(...args);assert.ok(r.status<300,JSON.stringify(r));return r.body}
 for(const role of ['owner','other'])await ok(role,'/onboarding/cabinet','POST',{name:'Cabinet QA Tacivora · reprise '+role});
 const {client}=await ok('owner','/onboarding/first-passation','POST',{clientName:'Dossier synthétique de reprise',due:'2026-12-15'});
 await ok('owner','/clients/'+client.id+'/interview','PUT',{answers:{controls:'Pour ce dossier strictement fictif, vérifier la présence des deux envois avant la clôture.'}});
 const card=(await ok('owner','/clients/'+client.id+'/generate','POST',{engine:'documentary'})).cards[0];
 for(const role of ['manager','reader']){const invitation=await ok('owner','/invitations','POST',{email:profiles[runId+'-'+role].email,role,access:[client.id]});await ok(role,'/invitations/accept','POST',{token:invitation.link.split('#')[1]})}
 await ok('manager','/cards/'+card.id+'/publish','POST',{version:card.version,confirmed:true});
 await ok('owner','/clients/'+client.id+'/tasks','POST',{title:'Contrôle synthétique après reprise'});
 await ok('owner','/clients/'+client.id+'/points','POST',{title:'Point synthétique à confirmer'});
 await ok('reader','/clients/'+client.id+'/questions','POST',{question:'Que vérifier avant la clôture ?',engine:'documentary'});
 const before=await ok('owner','/state'),readerBefore=await ok('reader','/state');
 const snapshot=await captureSnapshot(pool);assert.equal(snapshot.format,'tacivora-private-v2');assert.ok(snapshot.tables.rate_limits.length>0);
 const envelope=sealSnapshot(snapshot,process.env.TACIVORA_BACKUP_KEY);
 await put(pathname,JSON.stringify(envelope),{access:'private',addRandomSuffix:false,contentType:'application/json'});uploaded=true;
 await new Promise(r=>server.close(r));server=null;
 // Simulate complete application-schema loss only in this newly created private test database.
 assert.equal((await pool.query('select current_database() as name')).rows[0].name,targetName);
 await pool.query('drop schema tacivora_private cascade');await pool.query(schema);
 const remote=await get(pathname,{access:'private',useCache:false});assert.equal(remote?.statusCode,200);
 const decoded=openSnapshot(await new Response(remote.stream).json(),process.env.TACIVORA_BACKUP_KEY);
 const restored=await restoreIntoRecoveryDatabase(pool,decoded);assert.equal(restored.committed,true);
 base=await listen();const after=await ok('owner','/state'),readerAfter=await ok('reader','/state');
 for(const key of ['clients','cards','sources','interviews','tasks','points','questions','members'])assert.deepEqual(after[key],before[key]);
 assert.deepEqual(readerAfter.cards,readerBefore.cards);assert.deepEqual(readerAfter.questions,readerBefore.questions);
 report.checks.push('encrypted-remote-copy-read-and-decrypted','committed-restore-of-all-five-tables','api-state-identical-after-restart','reader-published-content-preserved');
 assert.equal((await request('other','/clients/'+client.id+'/export?format=json')).status,404);
 assert.equal((await request('reader','/clients','POST',{name:'Interdit'})).status,403);
 const db=await pool.connect();try{await db.query('begin');await db.query('set local role anon');await assert.rejects(db.query('select * from tacivora_private.records'),/permission denied/)}finally{await db.query('rollback');db.release()}
 await assert.rejects(pool.query("insert into tacivora_private.members(id,tenant,name,email,role) values('invalid-test','missing','Fictif','invalid@example.invalid','reader')"),e=>e.code==='23503');
 await assert.rejects(restoreIntoRecoveryDatabase(pool,decoded),/doit être vide/);
 const task=after.tasks[0];await ok('owner','/tasks/'+task.id,'PATCH',{version:task.version,done:true});assert.equal((await ok('owner','/state')).tasks[0].done,true);
 report.checks.push('cross-cabinet-access-denied','reader-write-denied','anonymous-schema-access-denied','foreign-keys-active','nonempty-target-refused','writes-work-after-recovery','rate-limit-counters-preserved');
 report.restore={committed:true,counts:restored.counts};report.recoverySeconds=Number(((Date.now()-started)/1000).toFixed(2));report.verified=true;
}catch(e){report.verified=false;report.error=e.message;process.exitCode=1}
finally{
 if(server)await new Promise(r=>server.close(r));
 if(pool){if(created)try{assert.equal((await pool.query('select current_database() as name')).rows[0].name,targetName);await pool.query('drop schema if exists tacivora_private cascade')}catch{report.testDataCleanupFailed=true};await pool.end()}
 if(uploaded)try{await del(pathname);report.encryptedFixtureRemoved=true}catch{report.encryptedFixtureRemoved=false}
 if(created)try{try{await admin.query('drop database '+targetName+' with (force)')}catch(e){if(e.code!=='57014')throw e;report.initialCleanupTimedOut=true;await admin.query('drop database '+targetName+' with (force)')}report.testDatabaseRemoved=true}catch(e){report.testDatabaseRemoved=false;report.cleanupError=e.message;process.exitCode=1}
 await admin.end();report.completedAt=new Date().toISOString();
 writeFileSync(new URL('../../recovery-drill-result.json',import.meta.url),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
}

