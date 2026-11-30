import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {AGREEMENT_DOCUMENT,AGREEMENT_HASH,agreementProfile,registerDataAgreement} from '../server/data-agreement.mjs';
import {readiness} from '../server/pilot-readiness.mjs';
import {agreementReceiptHtml} from '../src/agreement-receipt.ts';

const profile={legalName:'Cabinet fictif QA',address:'Adresse professionnelle fictive QA',registration:'123456789',representative:'Personne fictive QA',privacyEmail:'qa@example.invalid',scope:'Un parcours documentaire fictif, sans donnée client réelle.'};
const acceptance={profile,accepted:true,authorized:true,documentVersion:AGREEMENT_DOCUMENT.version,documentHash:AGREEMENT_HASH,expectedVersion:null};

test('readable receipt uses the saved document and escapes all declared text',()=>{
 const html=agreementReceiptHtml({profile:{...profile,legalName:'<script>forged</script>'},documentVersion:AGREEMENT_DOCUMENT.version,documentHash:AGREEMENT_HASH,acceptedAt:'2026-11-16T12:00:00Z',actor:{name:'QA',email:'qa@example.invalid'},document:AGREEMENT_DOCUMENT});
 assert.match(html,/&lt;script&gt;forged&lt;\/script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/Mode documentaire|mode documentaire/);assert.ok(html.includes(AGREEMENT_HASH));assert.ok(html.includes(AGREEMENT_DOCUMENT.version));assert.match(html,/ne vaut pas confirmation/);
});

test('agreement profile rejects incomplete identities, invalid contact, HTML and excess instructions; strips untrusted fields',()=>{
 for(const change of [{legalName:''},{address:'<script>'},{privacyEmail:'not-an-email'},{registration:'ABC'},{scope:'x'.repeat(601)},{representative:'A\nB'}])assert.throws(()=>agreementProfile({...profile,...change}));
 assert.deepEqual(agreementProfile({...profile,tenant:'B',actor:{id:'forged'},acceptedAt:'forged'}),profile);
 assert.equal(AGREEMENT_HASH.length,64);
});

test('agreement changes one readiness item without granting real-data access',()=>{
 const before=readiness(),after=readiness({activeAgreementHash:AGREEMENT_HASH,agreement:{documentHash:AGREEMENT_HASH,receiptId:'fixture'}});
 assert.equal(after.completed,before.completed+1);
 assert.equal(after.checks.find(c=>c.id==='contracts').ready,true);
 assert.equal(after.realDataAllowed,false);
 assert.equal(readiness({activeAgreementHash:AGREEMENT_HASH,agreement:{documentHash:'previous',receiptId:'fixture'}}).checks.find(c=>c.id==='contracts').ready,false);
});

test('agreement routes isolate tenants and receipts, require explicit consent and current version, preserve evidence and handle conflicts',async()=>{
 const rows=new Map(),audits=[];
 const store={get:async(id,kind,tenant)=>{const r=rows.get(id);return r?.kind===kind&&r.tenant===tenant?r:null},put:async(kind,tenant,client,data,id)=>{assert.equal(rows.has(id),false);const r={...data,id,kind,tenant,client,version:1};rows.set(id,r);return r},update:async(row,expected,data)=>{assert.equal(expected,row.version);const r={...data,id:row.id,kind:row.kind,tenant:row.tenant,version:row.version+1};rows.set(row.id,r);return r},audit:async(...args)=>audits.push(args)};
 const app=express();app.use(express.json());app.use((req,res,next)=>{if(!req.headers['x-user'])return res.sendStatus(401);req.accountId=req.headers['x-user'];next()});
 registerDataAgreement(app,{tenantWork:async(id,cb)=>cb({query:async()=>({rows:[{name:'Cabinet QA'}]})},store,{id,tenant:id==='other'?'B':'A',role:id==='reader'?'reader':'admin',name:'Utilisateur QA',email:'verified@example.invalid'})});
 app.use((e,req,res,next)=>res.status(e.status||500).json({error:e.message}));
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 const request=async(user,path='/api/data-agreement',body)=>{const r=await fetch('http://127.0.0.1:'+server.address().port+path,{method:body?'POST':'GET',headers:{...(user?{'x-user':user}:{}),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});return {status:r.status,body:r.status===401?null:await r.json()}};
 try{
  assert.equal((await request()).status,401);
  assert.equal((await request('reader')).status,403);
  assert.equal((await request('reader','/api/data-agreement/accept',acceptance)).status,403);
  assert.equal((await request('reader','/api/data-agreement/receipt')).status,403);
  assert.equal((await request('owner','/api/data-agreement/accept',{...acceptance,accepted:false})).status,400);
  assert.equal((await request('owner','/api/data-agreement/accept',{...acceptance,authorized:false})).status,400);
  assert.equal((await request('owner','/api/data-agreement/accept',{...acceptance,documentHash:'forged'})).status,409);
  assert.equal((await request('owner','/api/data-agreement/accept',{...acceptance,documentVersion:'old'})).status,409);
  assert.equal((await request('owner','/api/data-agreement/accept',{...acceptance,expectedVersion:8})).status,409);
  assert.equal(rows.size,0);
  const result=await request('owner','/api/data-agreement/accept',{...acceptance,tenant:'B',actor:{id:'forged'},acceptedAt:'forged'});
  assert.equal(result.status,200);assert.equal(result.body.realDataAllowed,false);
  const first=result.body.agreement;assert.equal(first.tenant,'A');assert.equal(first.actor.id,'owner');assert.notEqual(first.acceptedAt,'forged');
  const receipt=(await request('owner','/api/data-agreement/receipt')).body.receipt;
  assert.deepEqual(receipt.document,AGREEMENT_DOCUMENT);assert.equal(receipt.documentHash,AGREEMENT_HASH);
  assert.equal((await request('other')).body.agreement,null);
  assert.equal((await request('other','/api/data-agreement/receipt')).status,404);
  const repeat=await request('owner','/api/data-agreement/accept',acceptance);assert.equal(repeat.body.reused,true);assert.equal(audits.length,1);assert.equal(rows.size,2);
  const revised={...acceptance,profile:{...profile,address:'Nouvelle adresse fictive QA'}};
  assert.equal((await request('owner','/api/data-agreement/accept',revised)).status,409);
  const changed=await request('owner','/api/data-agreement/accept',{...revised,expectedVersion:1});assert.equal(changed.status,200);assert.equal(changed.body.agreement.version,2);
  assert.equal(rows.get(receipt.id).profile.address,profile.address);assert.equal(audits.length,2);assert.equal(rows.size,3);
  assert.equal((await request('owner')).body.current,true);
 }finally{await new Promise(resolve=>server.close(resolve))}
});
