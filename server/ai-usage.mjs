import {paidPlan} from './chat-models.mjs';
import {createHash} from 'node:crypto';

const quotaHash=value=>createHash('sha256').update(value).digest('hex');
export const CABINET_AI_DAILY=10;
export const CABINET_AI_WEEKLY=50;
export const CABINET_AI_MONTHLY=50;
export const PUBLIC_AI_DAILY=10;
export const PUBLIC_AI_WEEKLY=50;
export const PUBLIC_AI_MONTHLY=240;
export const PUBLIC_AI_KEYS={general:'public-ai-ip',dossier:'public-ai-dossier-ip',voice:'public-ai-voice-ip'};
export const PUBLIC_AI_TOTAL_DAILY=PUBLIC_AI_DAILY*Object.keys(PUBLIC_AI_KEYS).length;
export const PUBLIC_AI_MESSAGES={general:'La limite quotidienne de l’assistant public et des brouillons TVA est atteinte.',
 dossier:'La limite quotidienne de réponses IA dans la démo est atteinte.',voice:'La limite quotidienne de dictées dans la démo est atteinte.'};

function nextDay(at){return new Date(Date.UTC(at.getUTCFullYear(),at.getUTCMonth(),at.getUTCDate()+1));}
function nextMonth(at){return new Date(Date.UTC(at.getUTCFullYear(),at.getUTCMonth()+1,1));}
export function aiPeriods(at=new Date()){
 const monday=new Date(Date.UTC(at.getUTCFullYear(),at.getUTCMonth(),at.getUTCDate()-((at.getUTCDay()+6)%7)));
 return {day:at.toISOString().slice(0,10),week:monday.toISOString().slice(0,10),
  dailyReset:nextDay(at).toISOString(),weeklyReset:new Date(monday.getTime()+7*86400000).toISOString()};
}
export function publicAiWindows(ip,at=new Date()){
 const period=aiPeriods(at);
 return [{kind:'daily',key:'public-ai-day:'+ip+':'+period.day,limit:PUBLIC_AI_TOTAL_DAILY,resetAt:period.dailyReset},
  {kind:'weekly',key:'public-ai-week:'+ip+':'+period.week,limit:PUBLIC_AI_WEEKLY,resetAt:period.weeklyReset}];
}

export function publicAiLimits(ip,scope='dossier',at=new Date()){
 if(!Object.hasOwn(PUBLIC_AI_KEYS,scope))throw new Error('Périmètre IA inconnu.');
 return [
  ...publicAiWindows(ip,at).map(w=>({...w,message:w.kind==='daily'?'La limite quotidienne d’utilisation de l’IA est atteinte.':'La limite hebdomadaire d’utilisation de l’IA est atteinte.'})),
  {kind:scope,key:PUBLIC_AI_KEYS[scope]+':'+ip,limit:PUBLIC_AI_DAILY,resetAt:null,seconds:86400,message:PUBLIC_AI_MESSAGES[scope]},
  {kind:'shared',key:'public-ai-month:'+at.toISOString().slice(0,7),limit:PUBLIC_AI_MONTHLY,resetAt:nextMonth(at).toISOString(),message:'La limite mensuelle des essais IA publics est atteinte.'},
 ];
}

// All four constraints are checked under one lock before any counter is spent.
// Rejections and concurrent requests cannot partly consume another window.
export async function reservePublicAi(pool,ip,scope='dossier',at=new Date()){
 const limits=publicAiLimits(ip,scope,at),db=await pool.connect();
 try{
  await db.query('begin');
  await db.query("select pg_advisory_xact_lock(hashtextextended('tacivora-public-ai-budget',0))");
  const records=await readUsageRecords(db,limits.map(l=>l.key));
  const blocked=limits.filter(l=>usageCount(records.get(l.key),l.limit)>=l.limit).map(l=>({...l,
   resetAt:l.resetAt??new Date(records.get(l.key).expires).toISOString()})).sort((a,b)=>Date.parse(b.resetAt)-Date.parse(a.resetAt));
  if(blocked.length)throw Object.assign(new Error(blocked[0].message),{status:429,retryAt:blocked[0].resetAt});
  for(const l of limits){const resetAt=l.resetAt??new Date(at.getTime()+l.seconds*1000).toISOString();
   await db.query(`insert into tacivora_private.rate_limits(key,count,expires) values($1,1,$2)
    on conflict(key) do update set count=case when rate_limits.expires<=now() then 1 else rate_limits.count+1 end,
    expires=case when rate_limits.expires<=now() then excluded.expires else rate_limits.expires end`,[quotaHash(l.key),resetAt]);
  }
  await db.query('commit');
 }catch(error){await db.query('rollback');throw error}finally{db.release()}
}

async function readUsageRecords(db,keys){
 const hashes=new Map(keys.map(key=>[key,quotaHash(key)]));
 const {rows}=await db.query(
  'select key,count,expires from tacivora_private.rate_limits where key=any($1::text[]) and expires>now()',[[...hashes.values()]]);
 const records=new Map(rows.map(row=>[row.key,row]));
 return new Map([...hashes].map(([key,hash])=>[key,records.get(hash)]));
}

function usageCount(record,limit){return Math.min(limit,Math.max(0,Number(record?.count??0)));}

function formatQuotas(limits,records){
 return limits.map(({kind,key,limit,resetAt,shared})=>{
  const record=records.get(key);
  const used=usageCount(record,limit);
  return {kind,limit,used:shared?null:used,remaining:shared?null:limit-used,saturated:used===limit,
   resetAt:resetAt??(record?.expires?new Date(record.expires).toISOString():null)};
 });
}


export async function cabinetLimits(store,tenant,env=process.env){
 const base={daily:CABINET_AI_DAILY,weekly:CABINET_AI_WEEKLY,monthly:CABINET_AI_MONTHLY,prefix:''};
 if(!store||!env.TACIVORA_PAID_AI_LIMITS)return base;
 const plan=await paidPlan(store,tenant,env);
 if(!plan)return base;
 let q;try{q=JSON.parse(env.TACIVORA_PAID_AI_LIMITS)?.[plan]}catch{return base}
 if(!q||![q.daily,q.weekly,q.monthly].every(v=>Number.isSafeInteger(v)&&v>0)||q.daily>q.weekly||q.weekly>q.monthly)return base;
 return {daily:q.daily,weekly:q.weekly,monthly:q.monthly,prefix:'paid:'+tenant+':'};
}
export async function cabinetAiUsage(db,tenant,namespace='production',at=new Date(),store){
 const quota=await cabinetLimits(store,tenant);
 const iso=at.toISOString();
 const days=Array.from({length:30},(_,index)=>{
  const day=new Date(Date.UTC(at.getUTCFullYear(),at.getUTCMonth(),at.getUTCDate()+index-29)).toISOString().slice(0,10);
  return {day,key:namespace+':ai-day:'+tenant+day};
 });
 const limits=[
  {kind:'cabinet',key:days.at(-1).key,limit:quota.daily,resetAt:nextDay(at).toISOString()},
  {kind:'shared',key:namespace+':ai-month:'+quota.prefix+iso.slice(0,7),limit:quota.monthly,resetAt:nextMonth(at).toISOString(),shared:!quota.prefix},
 ];
 const period=aiPeriods(at),weekly={kind:'weekly',key:namespace+':ai-week:'+tenant+period.week,limit:quota.weekly,resetAt:period.weeklyReset};
 const records=await readUsageRecords(db,[...days.map(day=>day.key),limits[1].key,weekly.key]);
 return {quotas:formatQuotas(limits,records),windows:formatQuotas([{...limits[0],kind:'daily'},weekly],records),
  daily:days.map(({day,key})=>({day,used:usageCount(records.get(key),quota.daily)}))};
}

export async function publicAiUsage(db,ip,at=new Date(),scope='dossier'){
 const windows=publicAiWindows(ip,at);
 const limits=[
  ...Object.entries(PUBLIC_AI_KEYS).map(([kind,key])=>({kind,key:key+':'+ip,limit:PUBLIC_AI_DAILY})),
  {kind:'shared',key:'public-ai-month:'+at.toISOString().slice(0,7),limit:PUBLIC_AI_MONTHLY,resetAt:nextMonth(at).toISOString(),shared:true},
 ];
 const records=await readUsageRecords(db,[...limits,...windows].map(limit=>limit.key));
 const quotas=formatQuotas(limits,records),selected=quotas.find(q=>q.kind===scope);
 if(!selected)throw new Error('Périmètre IA inconnu.');
 const aggregate=formatQuotas(windows,records);
 const blockedBy=publicAiLimits(ip,scope,at).filter(l=>usageCount(records.get(l.key),l.limit)>=l.limit)
  .map(l=>({kind:l.kind,message:l.message,resetAt:l.resetAt??new Date(records.get(l.key).expires).toISOString()}));
 return {quotas,scope,blockedBy,windows:[{...selected,kind:'daily',resetAt:selected.resetAt??new Date(at.getTime()+86400000).toISOString()},aggregate.find(w=>w.kind==='weekly')],totals:aggregate};
}
