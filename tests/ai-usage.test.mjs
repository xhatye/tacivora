import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cabinetAiUsage,publicAiUsage,publicAiWindows,aiPeriods} from '../server/ai-usage.mjs';
import {registerPublicAi} from '../server/public-ai.mjs';

const now=new Date('2026-11-26T19:03:00.000Z');
const expires='2026-11-26T21:00:00.000Z';
const hash=value=>createHash('sha256').update(value).digest('hex');
const database=(entries,expectedKeys)=>({query:async(sql,[keys])=>{
  assert.match(sql,/expires>now\(\)/);
  assert.deepEqual(keys,expectedKeys.map(hash));
  return {rows:entries.map(([key,count])=>({key:hash(key),count,expires}))};
}});

test('cabinet reports 30 dated daily counts across months and only the state of the common monthly limit',async()=>{
 const dateAt=index=>new Date(Date.UTC(2026,10,index-3)).toISOString().slice(0,10);
 const keys=[...Array.from({length:30},(_,index)=>'production:ai-day:tenant-1'+dateAt(index)),'production:ai-month:2026-11','production:ai-week:tenant-12026-11-23'];
 const {quotas,daily}=await cabinetAiUsage(database([[keys[0],2],[keys[28],4],[keys[29],3],[keys[30],50]],keys),'tenant-1','production',now);
 assert.deepEqual(quotas,[
  {kind:'cabinet',limit:10,used:3,remaining:7,saturated:false,resetAt:'2026-11-27T00:00:00.000Z'},
  {kind:'shared',limit:50,used:null,remaining:null,saturated:true,resetAt:'2026-12-01T00:00:00.000Z'},
 ]);
 assert.equal(daily.length,30);
 assert.deepEqual(daily.slice(0,2),[{day:'2026-10-28',used:2},{day:'2026-10-29',used:0}]);
 assert.deepEqual(daily.slice(-2),[{day:'2026-11-25',used:4},{day:'2026-11-26',used:3}]);
});

test('public counters reflect each bucket and do not use a shared count as a personal balance',async()=>{
 const keys=['public-ai-ip:example','public-ai-dossier-ip:example','public-ai-voice-ip:example','public-ai-month:2026-11',...publicAiWindows('example',now).map(item=>item.key)];
 const {quotas}=await publicAiUsage(database([[keys[1],11]],keys),'example',now);
 assert.deepEqual(quotas[0],{kind:'general',limit:10,used:0,remaining:10,saturated:false,resetAt:null});
 assert.deepEqual(quotas[1],{kind:'dossier',limit:10,used:10,remaining:0,saturated:true,resetAt:expires});
 assert.equal(quotas[3].limit,240);
 assert.equal(quotas[3].used,null);
});

test('calendar quotas reset at UTC midnight and Monday, including year boundaries',()=>{
 assert.deepEqual(aiPeriods(new Date('2027-01-03T23:59:59Z')),{day:'2027-01-03',week:'2026-12-28',dailyReset:'2027-01-04T00:00:00.000Z',weeklyReset:'2027-01-04T00:00:00.000Z'});
 assert.equal(aiPeriods(new Date('2027-01-04T00:00:00Z')).week,'2027-01-04');
});

test('summary reports actual combined daily and weekly counts without exposing the shared monthly balance',async()=>{
 const windows=publicAiWindows('fixture',now);
 const keys=['public-ai-ip:fixture','public-ai-dossier-ip:fixture','public-ai-voice-ip:fixture','public-ai-month:2026-11',...windows.map(item=>item.key)];
 const result=await publicAiUsage(database([[windows[0].key,6],[windows[1].key,25]],keys),'fixture',now);
 assert.deepEqual(result.windows.map(({kind,used,remaining,limit})=>({kind,used,remaining,limit})),[
  {kind:'daily',used:6,remaining:24,limit:30},{kind:'weekly',used:25,remaining:25,limit:50}]);
});

test('daily and weekly public limits reject before calling a model and all tools use the same windows',async()=>{
 const handlers=new Map(),counts=new Map(),windows=publicAiWindows('quota-test');let calls=0;
 registerPublicAi({get:()=>{},post:(path,handler)=>handlers.set(path,handler)},{available:()=>true,
  limited:async(key,max,_ttl,message)=>{if((counts.get(key)??0)>=max)throw Object.assign(new Error(message),{status:429});counts.set(key,(counts.get(key)??0)+1)},
  siteModel:async()=>{calls++;return {engine:'ai',paragraphs:['Réponse'],links:[]}}});
 const ask=()=>handlers.get('/api/public/assistant')({headers:{'x-tacivora-client-ip':'quota-test'},socket:{},body:{question:'À quoi sert Tacivora ?'}},{json:value=>value});
 counts.set(windows[0].key,windows[0].limit);
 await assert.rejects(ask(),{status:429,message:/quotidienne/});assert.equal(calls,0);
 counts.set(windows[0].key,0);counts.set(windows[1].key,windows[1].limit);
 await assert.rejects(ask(),{status:429,message:/hebdomadaire/});assert.equal(calls,0);
 counts.clear();await ask();assert.equal(calls,1);assert.equal(counts.get(windows[0].key),1);assert.equal(counts.get(windows[1].key),1);
});
