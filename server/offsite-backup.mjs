import {createBackupStorage} from './backup-storage.mjs';
import {timingSafeEqual} from 'node:crypto';
import {captureSnapshot,sealSnapshot,openSnapshot,rehearseSnapshot} from './backup.mjs';
import {database} from './cloud-store.mjs';
import {freshProof} from './pilot-readiness.mjs';
import {cleanExpiredCounters,cleanExpiredConnectionStates,cleanBusinessAuditData} from './retention.mjs';

const prefix='tacivora-backups/';
const storage=()=>createBackupStorage();
const configured=()=>storage().configured();
export function cronAuthorized(header){const secret=process.env.CRON_SECRET;if(!secret||secret.length<32)return false;const expected=Buffer.from('Bearer '+secret),received=Buffer.from(header||'');return received.length===expected.length&&timingSafeEqual(received,expected)}
async function readJson(path){return storage().readJson(path)}
export async function backupStatus(){
 if(!configured())return {configured:false,state:'missing'};
 try{const s=await readJson(prefix+'status.json');return {...s,configured:true,stale:!freshProof(s.completedAt,2)}}catch{return {configured:true,state:'unknown',stale:true}}
}
export async function operationsStatus(){
 try{const proof=await readJson('tacivora-operations/status.json');return {checkedAt:proof.checkedAt,recovery:proof.recovery,keyRecovery:proof.keyRecovery,notifications:proof.notifications,commercialUseAllowed:proof.commercialUseAllowed,hosting:proof.hosting,pilot:proof.pilot,documentaryLaunch:proof.documentaryLaunch}}
 catch{return {recovery:{verified:false},keyRecovery:{verified:false},notifications:{runtimeIncidents:false,reason:'Configuration à vérifier'},commercialUseAllowed:false}}
}
export async function runOffsiteBackup(){
 if(!configured())throw new Error('Sauvegarde non configurée.');
 if(process.env.TACIVORA_HOSTING_PROVIDER==='supabase'&&new URL(process.env.POSTGRES_URL).port==='6543'){
  throw new Error('La sauvegarde requiert une connexion PostgreSQL en mode session.');
 }
 const pool=database(),lock=await pool.connect();
 try{
  if(!(await lock.query("select pg_try_advisory_lock(hashtextextended('tacivora-offsite-backup',0)) as locked")).rows[0].locked)throw new Error('Sauvegarde déjà en cours.');
  const startedAt=new Date().toISOString();
  try{
   const snapshot=await captureSnapshot(pool),envelope=sealSnapshot(snapshot,process.env.TACIVORA_BACKUP_KEY),body=JSON.stringify(envelope);
   if(Buffer.byteLength(body)>14000000)throw new Error('Limite de sauvegarde gratuite atteinte.');
   const inventory=await storage().inventory(prefix);
   if(inventory.hasMore||inventory.blobs.reduce((n,b)=>n+b.size,0)>200000000)throw new Error('Quota conservateur de stockage atteint.');
   const pathname=prefix+startedAt.replace(/[:.]/g,'-')+'.enc.json';
   await storage().writeJson(pathname,envelope);
   // Verify a fresh remote read, authenticated decryption and restoration in temporary tables.
   const decoded=openSnapshot(await readJson(pathname),process.env.TACIVORA_BACKUP_KEY),rehearsal=await rehearseSnapshot(pool,decoded);
   const state={state:'verified',startedAt,completedAt:new Date().toISOString(),temporaryRestoreVerified:rehearsal.verified,retentionDays:7,bytes:Buffer.byteLength(body)};
   await storage().writeJson(prefix+'status.json',state,{overwrite:true});
   const expired=inventory.blobs.filter(b=>b.pathname.endsWith('.enc.json')&&Date.now()-new Date(b.uploadedAt).getTime()>7*86400000);
   if(expired.length)await storage().remove(expired.map(b=>b.pathname));
   // No business content is purged; failed maintenance makes the backup status fail closed.
   await cleanExpiredCounters(pool);
   await cleanExpiredConnectionStates(pool);
   await cleanBusinessAuditData(pool);
   return state;
  }catch(e){await storage().writeJson(prefix+'status.json',{state:'failed',attemptedAt:startedAt},{overwrite:true}).catch(()=>{});console.error('TACIVORA_BACKUP_FAILED');throw e}
 }finally{await lock.query("select pg_advisory_unlock(hashtextextended('tacivora-offsite-backup',0))").catch(()=>{});lock.release()}
}
