import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackupStorage} from '../server/backup-storage.mjs';

test('Netlify backup storage stays private, in Frankfurt, and rejects overwrites by default',async()=>{
 const records=new Map(),opens=[];
 const storeFactory=options=>{opens.push(options);return {
  set:async(key,body,options)=>{if(options.onlyIfNew&&records.has(key))return {modified:false};records.set(key,{body,metadata:options.metadata});return {modified:true}},
  get:async key=>records.has(key)?JSON.parse(records.get(key).body):null,
  getMetadata:async key=>records.get(key),
  list:()=>({async *[Symbol.asyncIterator](){yield {blobs:[...records.keys()].filter(k=>k.startsWith('tacivora-backups/')).map(key=>({key}))}}}),
  delete:async key=>records.delete(key),
 }};
 const storage=createBackupStorage({env:{TACIVORA_BACKUP_PROVIDER:'netlify',TACIVORA_BACKUP_KEY:'a'.repeat(64),NETLIFY:'true'},storeFactory});
 assert.equal(storage.configured(),true);
 const path='tacivora-backups/fictional.enc.json';
 await storage.writeJson(path,{ciphertext:'encrypted-fixture'});
 assert.deepEqual(await storage.readJson(path),{ciphertext:'encrypted-fixture'});
 await assert.rejects(storage.writeJson(path,{}),/existe/);
 await storage.writeJson('tacivora-backups/status.json',{state:'verified'},{overwrite:true});
 await storage.writeJson('tacivora-backups/status.json',{state:'failed'},{overwrite:true});
 assert.equal((await storage.readJson('tacivora-backups/status.json')).state,'failed');
 const inventory=await storage.inventory();assert.equal(inventory.blobs.length,2);assert.equal(inventory.hasMore,false);assert.ok(inventory.blobs.every(b=>b.size>0));
 await assert.rejects(storage.remove([path,'tacivora-backups/status.json']),/refusée/);assert.ok(records.has(path));
 await assert.rejects(storage.writeJson('../foreign',{}),/refusé/);
 await assert.rejects(storage.inventory('foreign/'),/refusé/);
 await storage.remove([path]);assert.equal(records.has(path),false);
 assert.ok(opens.every(o=>o.name==='tacivora-backups-private'&&o.region==='eu-central-1'&&o.consistency==='strong'));
});

test('Netlify retention fails closed when remote backup metadata is missing',async()=>{
 const storage=createBackupStorage({env:{TACIVORA_BACKUP_PROVIDER:'netlify'},storeFactory:()=>({list:()=>({async *[Symbol.asyncIterator](){yield {blobs:[{key:'tacivora-backups/fixture.enc.json'}]}}}),getMetadata:async()=>null})});
 await assert.rejects(storage.inventory(),/Métadonnées/);
 assert.equal(storage.configured(),false);
 assert.throws(()=>createBackupStorage({env:{TACIVORA_BACKUP_PROVIDER:'unknown'}}),/inconnu/);
});

test('Existing Vercel backups keep private access and pathname-based retention',async()=>{
 const calls=[];const blob={get:async(path,options)=>{calls.push(options);return {statusCode:200,stream:new Response('{"state":"verified"}').body}},put:async(...args)=>calls.push(args),list:async args=>({blobs:[],hasMore:false,...args}),del:async paths=>calls.push(paths)};
 const storage=createBackupStorage({env:{TACIVORA_BACKUP_KEY:'b'.repeat(64),BLOB_READ_WRITE_TOKEN:'fixture'},blob});
 assert.equal(storage.provider,'vercel');assert.equal(storage.configured(),true);
 assert.equal((await storage.readJson('tacivora-backups/status.json')).state,'verified');
 assert.deepEqual(calls[0],{access:'private',useCache:false});
 await storage.writeJson('tacivora-backups/status.json',{state:'verified'},{overwrite:true});assert.equal(calls[1][2].access,'private');assert.equal(calls[1][2].allowOverwrite,true);
 await storage.remove(['tacivora-backups/fixture.enc.json']);assert.deepEqual(calls[2],['tacivora-backups/fixture.enc.json']);
});
