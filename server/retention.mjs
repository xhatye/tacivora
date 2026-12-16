// Limited technical cleanup. Never deletes dossier content, sources, answers or AI quota records.
export const retentionPolicy={version:'2026-12-04',expiredInvitationsDays:30,auditDays:180,connectionStatesGraceDays:1,backupDays:7,content:'Conservé dans le cabinet jusqu’à effacement administratif ; durée à fixer selon les instructions du cabinet.',aiRuns:'Conservés pour les quotas et l’idempotence ; inclus dans l’effacement du cabinet.'};
// CASE also handles malformed historical states without unsafe numeric casts.
const expiredConnectionState="kind='connection-states' and case when payload->>'expires' ~ '^[0-9]{1,16}$' then (payload->>'expires')::numeric < extract(epoch from now())*1000-86400000 else created < now()-interval '1 day' end";
export async function maintainTenant(db,tenant,{apply=false}={}){
 if(typeof tenant!=='string'||!tenant)throw new Error('Cabinet requis.');
 const clauses=[['invitations','invitations',"tenant=$1 and expires < now()-interval '30 days'"],['audit','records',"tenant=$1 and kind='audit' and created < now()-interval '180 days'"],['connectionStates','records','tenant=$1 and '+expiredConnectionState]];
 const counts={};for(const [key,table,where] of clauses){
  const r=await db.query(apply?`delete from tacivora_private.${table} where ${where}`:`select count(*)::int as count from tacivora_private.${table} where ${where}`,[tenant]);counts[key]=apply?r.rowCount:r.rows[0].count;
 }
 return {policy:retentionPolicy,mode:apply?'applied':'preview',counts};
}

// Global hashed counters have no tenant key. Only a completed backup job calls this.
// A 7-day grace period follows expiry; active monthly budgets remain untouched.
export async function cleanExpiredCounters(db){
 const result=await db.query("delete from tacivora_private.rate_limits where expires < now()-interval '7 days'");
 return {expiredCounters:result.rowCount};
}

// Called only after a verified offsite backup, alongside expired counters.
export async function cleanExpiredConnectionStates(db){
 const result=await db.query('delete from tacivora_private.records where '+expiredConnectionState);
 return {expiredConnectionStates:result.rowCount};
}

// Only deletes business intake and aggregate events after the approved retention periods.
export async function cleanBusinessAuditData(db){
 const available=(await db.query("select to_regclass('tacivora_private.business_leads') is not null as leads,to_regclass('tacivora_private.business_funnel') is not null as metrics")).rows[0];
 if(!available?.leads||!available.metrics)return {leads:0,metrics:0};
 const leads=await db.query("delete from tacivora_private.business_leads where created < now()-interval '90 days'");
 const metrics=await db.query("delete from tacivora_private.business_funnel where day < current_date-365");
 return {leads:leads.rowCount,metrics:metrics.rowCount};
}
