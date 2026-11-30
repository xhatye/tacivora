import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {emptyPilot,validatePilot,pilotTotals} from '../server/generated/pilot-metrics.mjs';
import {registerPilotReview} from '../server/pilot-review.mjs';

test('pilot measurements preserve unknowns and negative net time',()=>{
 assert.equal(pilotTotals(emptyPilot).netMinutes,null);
 const review=validatePilot({...emptyPilot,questions:3,beforeMinutes:30,afterMinutes:12,preparationMinutes:40,answered:2,correctSources:1});
 assert.deepEqual(pilotTotals(review),{netMinutes:-22,sourceRate:33});
 assert.equal(pilotTotals({...review,preparationMinutes:0}).netMinutes,18);
 assert.equal(pilotTotals({...review,questions:0}).netMinutes,null);
});
test('pilot rejects impossible dates, misleading counts, non-finite values and strips extra data',()=>{
 for(const changes of [{start:'2026-02-30'},{start:'2026-12-01',end:'2026-11-01'},{questions:3,answered:4},{questions:3,answered:1,correctSources:2},{questions:1.5},{afterMinutes:-1},{beforeMinutes:Infinity},{blockers:'x'.repeat(1001)}])assert.throws(()=>validatePilot({...emptyPilot,...changes}));
 assert.equal(validatePilot({...emptyPilot,tenant:'other',id:'arbitrary',profit:1000}).tenant,undefined);
});
test('saved pilot review is admin-only, tenant-bound and conflict-aware',async()=>{
 const rows=new Map(),audits=[];
 const app=express();app.use(express.json());
 app.use((req,res,next)=>{if(!req.headers['x-user'])return res.sendStatus(401);req.accountId=req.headers['x-user'];next()});
 const store={get:async(id,kind,tenant)=>{const r=rows.get(id);return r?.tenant===tenant?r:null},put:async(kind,tenant,client,data,id)=>{const r={...data,id,tenant,version:1};rows.set(id,r);return r},update:async(row,expected,data)=>{if(row.version!==expected)throw Object.assign(new Error('Conflict'),{status:409});const r={...data,id:row.id,tenant:row.tenant,version:row.version+1};rows.set(row.id,r);return r},audit:async(...args)=>audits.push(args)};
 registerPilotReview(app,{tenantWork:async(id,cb)=>cb(null,store,{id,tenant:id==='other'?'B':'A',role:id==='reader'?'reader':'admin'})});
 app.use((err,req,res,next)=>res.status(err.status||500).json({error:err.message}));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 async function request(user,method='GET',body){const r=await fetch(`http://127.0.0.1:${server.address().port}/api/pilot/review`,{method,headers:{...(user?{'x-user':user}:{}),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});return {status:r.status,body:r.status===401?null:await r.json()}}
 try{
  assert.equal((await request(null)).status,401);
  assert.equal((await request('reader')).status,403);
  assert.equal((await request('reader','PUT',{review:emptyPilot,version:null})).status,403);
  assert.equal((await request('owner','PUT',{review:emptyPilot,version:12})).status,409);
  const first=await request('owner','PUT',{review:emptyPilot,version:null});assert.equal(first.status,200);assert.equal(first.body.review.version,1);
  assert.equal((await request('other')).body.review,null);
  assert.equal((await request('owner','PUT',{review:{...emptyPilot,beforeMinutes:15},version:1})).status,200);
  assert.equal((await request('owner','PUT',{review:emptyPilot,version:1})).status,409);
  assert.equal((await request('owner','PUT',{review:{...emptyPilot,questions:1,answered:2},version:2})).status,400);
  assert.equal(audits.length,2);assert.equal((await request('owner')).body.review.version,2);
 }finally{await new Promise(r=>server.close(r))}
});
