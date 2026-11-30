// Limited technical cleanup. Never deletes dossier content, sources, answers or AI quota records.
export const retentionPolicy={version:'2026-10-30',expiredInvitationsDays:30,auditDays:180,backupDays:7,content:'Conservé dans le cabinet jusqu’à effacement administratif ; durée du pilote à contractualiser.',aiRuns:'Conservés pour les quotas et l’idempotence ; inclus dans l’effacement du cabinet.'};
export async function maintainTenant(db,tenant,{apply=false}={}){
 if(typeof tenant!=='string'||!tenant)throw new Error('Cabinet requis.');
 const clauses=[['invitations','invitations',"tenant=$1 and expires < now()-interval '30 days'"],['audit','records',"tenant=$1 and kind='audit' and created < now()-interval '180 days'"]];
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
