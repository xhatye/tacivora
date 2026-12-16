import test from 'node:test';
import assert from 'node:assert/strict';
import {exportCabinetRecords} from '../server/privacy-export.mjs';

test('cabinet export preserves business data but never exports connection credentials or OAuth states',()=>{
 const records=[{id:'doc',kind:'sources',payload:{text:'Le document parle du champ accessToken.'}},{id:'state',kind:'connection-states',payload:{encrypted:'pkce-secret',actorId:'u'}},{id:'grant',kind:'connection-grants',tenant:'t',version:2,payload:{provider:'gmail',actorId:'u',scope:{labelId:'inbox'},encrypted:'ciphertext-secret',accessToken:'plain-secret',refreshToken:'refresh-secret',revoked:false}}];
 const original=structuredClone(records),result=exportCabinetRecords(records);
 assert.deepEqual(result.map(x=>x.id),['doc','grant']);assert.deepEqual(result[0],records[0]);
 assert.deepEqual(result[1],{id:'grant',kind:'connection-grants',tenant:'t',version:2,payload:{provider:'gmail',actorId:'u',scope:{labelId:'inbox'},revoked:false,reconnectRequired:true}});
 for(const secret of ['pkce-secret','ciphertext-secret','plain-secret','refresh-secret'])assert.equal(JSON.stringify(result).includes(secret),false);
 assert.deepEqual(records,original,'export does not mutate stored authorization');
});

test('revoked or missing grants do not become authorized through export',()=>{
 const result=exportCabinetRecords([{kind:'connection-grants',payload:{provider:'onedrive',revoked:true,encrypted:null}}]);
 assert.equal(result[0].payload.revoked,true);assert.equal(result[0].payload.reconnectRequired,false);assert.equal('encrypted' in result[0].payload,false);
});
