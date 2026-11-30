import test from 'node:test';
import assert from 'node:assert/strict';
import {sealRecoveryKey,openRecoveryKey} from '../scripts/portable-recovery-crypto.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {sealSnapshot} from '../server/backup.mjs';
test('capsule portable : récupération indépendante de Windows, phrase erronée et altération refusées',()=>{
 const key='ac'.repeat(32),pass='phrase de récupération fictive de test';
 const capsule=sealRecoveryKey(key,pass);
 assert.equal(openRecoveryKey(JSON.parse(JSON.stringify(capsule)),pass),key);
 assert.ok(!JSON.stringify(capsule).includes(key));
 assert.throws(()=>openRecoveryKey(capsule,'autre phrase fictive suffisamment longue'));
 assert.throws(()=>openRecoveryKey({...capsule,tag:'00'.repeat(16)},pass));
 assert.throws(()=>openRecoveryKey({...capsule,rounds:600000000},pass));
 assert.throws(()=>sealRecoveryKey(key,'courte'));
});

test('vérification portable : ouvre une copie fictive sans clé DPAPI et ne révèle aucun secret',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'tacivora-portable-test-')),key='bd'.repeat(32),pass='autre phrase de récupération fictive';
 try{
  await writeFile(join(dir,'portable-key.enc.json'),JSON.stringify(sealRecoveryKey(key,pass)));
  const sample={format:'tacivora-private-v2',scope:'all-cabinets',createdAt:'2026-11-04T00:00:00Z',tables:{tenants:[],members:[],records:[],invitations:[],rate_limits:[]}};
  await writeFile(join(dir,'latest.enc.json'),JSON.stringify(sealSnapshot(sample,key)));
  const result=spawnSync(process.execPath,['scripts/portable-recovery.mjs','verify',dir],{encoding:'utf8',env:{...process.env,TACIVORA_BACKUP_KEY:'',TACIVORA_RECOVERY_PASSPHRASE:pass}});
  assert.equal(result.status,0,result.stderr);const report=JSON.parse(result.stdout);assert.equal(report.snapshotDecryptionVerified,true);assert.equal(report.windowsProfileRequired,false);assert.equal(result.stdout.includes(key)||result.stdout.includes(pass),false);
 }finally{await rm(dir,{recursive:true,force:true})}
});
