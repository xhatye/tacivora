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

export async function cabinetAiUsage(db,tenant,namespace='production',at=new Date()){
 const iso=at.toISOString();
 const days=Array.from({length:30},(_,index)=>{
  const day=new Date(Date.UTC(at.getUTCFullYear(),at.getUTCMonth(),at.getUTCDate()+index-29)).toISOString().slice(0,10);
  return {day,key:namespace+':ai-day:'+tenant+day};
 });
 const limits=[
  {kind:'cabinet',key:days.at(-1).key,limit:CABINET_AI_DAILY,resetAt:nextDay(at).toISOString()},
  {kind:'shared',key:namespace+':ai-month:'+iso.slice(0,7),limit:CABINET_AI_MONTHLY,resetAt:nextMonth(at).toISOString(),shared:true},
 ];
 const period=aiPeriods(at),weekly={kind:'weekly',key:namespace+':ai-week:'+tenant+period.week,limit:CABINET_AI_WEEKLY,resetAt:period.weeklyReset};
 const records=await readUsageRecords(db,[...days.map(day=>day.key),limits[1].key,weekly.key]);
 return {quotas:formatQuotas(limits,records),windows:formatQuotas([{...limits[0],kind:'daily'},weekly],records),
  daily:days.map(({day,key})=>({day,used:usageCount(records.get(key),CABINET_AI_DAILY)}))};
}

export async function publicAiUsage(db,ip,at=new Date()){
 const windows=publicAiWindows(ip,at);
 const limits=[
  ...Object.entries(PUBLIC_AI_KEYS).map(([kind,key])=>({kind,key:key+':'+ip,limit:PUBLIC_AI_DAILY})),
  {kind:'shared',key:'public-ai-month:'+at.toISOString().slice(0,7),limit:PUBLIC_AI_MONTHLY,resetAt:nextMonth(at).toISOString(),shared:true},
 ];
 const records=await readUsageRecords(db,[...limits,...windows].map(limit=>limit.key));
 return {quotas:formatQuotas(limits,records),windows:formatQuotas(windows,records)};
}
