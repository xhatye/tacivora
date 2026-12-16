import {businessOffers,handoverPack} from '../shared/business-offers.mjs';
import {activePack} from './billing-pack.mjs';
// Capacity checks run inside the same transaction and tenant lock as the mutation.
export const PLAN_LIMITS=Object.fromEntries(Object.entries(businessOffers).map(([id,{users,clients,campaigns}])=>[id,{users,clients,campaigns}]));
export const DISCOVERY_LIMITS={users:5,clients:3,campaigns:1};
export const limitsEnabled=(env=process.env)=>env.STRIPE_ENFORCE_LIMITS==='true'||env.STRIPE_MODE==='live';
export function planCapacity(billing,env=process.env){
 const mode=env.STRIPE_MODE||'test';
 if(billing?.mode===mode&&billing.paidAccess===true&&['active','trialing'].includes(billing.status)&&Object.hasOwn(PLAN_LIMITS,billing.plan))return {plan:billing.plan,limits:PLAN_LIMITS[billing.plan],canCreate:true};
 if(activePack(billing,mode))return {plan:'pack',limits:{users:5,clients:handoverPack.clients,campaigns:handoverPack.campaigns},canCreate:true,pack:billing.pack};
 if(billing?.mode===mode&&billing.pack)return {plan:'pack',limits:DISCOVERY_LIMITS,canCreate:false};
 return {plan:'discovery',limits:DISCOVERY_LIMITS,canCreate:!billing||mode==='test'};
}
const stop=message=>{throw Object.assign(new Error(message),{status:402})};
export function assertCapacity(capacity,kind,used){
 if(!capacity.canCreate)stop('Votre abonnement ne permet plus de créer de nouveaux éléments. Consultez la facturation du cabinet.');
 if(!Number.isInteger(used)||used<0)throw new Error('Décompte d’utilisation invalide.');
 if(capacity.limits[kind]!==null&&used>=capacity.limits[kind])stop('La limite de votre offre est atteinte : '+capacity.limits[kind]+' '+({users:'utilisateurs et invitations en cours',clients:'dossiers actifs',campaigns:'passations actives'}[kind])+'. Consultez la facturation du cabinet.');
}
export const activeCampaign=data=>!['clôturée','archivée'].includes(data.status);
export const activeClient=data=>!['archived','archivée','Archivé','Archivée'].includes(data.status);
const packWork=new Set(['clients','campaigns','cards','sources','interviews','tasks','points','questions','handover-plans','vat-covers','handover-questions','vat-campaigns']);
async function capacity(db,tenant,env){
 await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[tenant]);
 const r=await db.query("select payload from tacivora_private.records where kind='billing' and tenant=$1 and id=$2",[tenant,'billing:'+tenant]);
 return planCapacity(r.rows[0]?.payload,env);
}
export async function enforceRecordCapacity(db,kind,tenant,data,previous,env=process.env){
 if(kind==='clients'&&!previous&&data.dataScope==='real'&&env.TACIVORA_DOCUMENTARY_LAUNCH!=='true'&&env.TACIVORA_REAL_PILOT_CABINET===tenant){
  await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[tenant]);
  const result=await db.query("select count(*)::int as total from tacivora_private.records where tenant=$1 and kind='clients' and payload->>'dataScope'='real'",[tenant]);
  if(result.rows[0].total>=3)stop('Le pilote accompagné est limité à trois dossiers réels.');
  return;
 }
 if(!limitsEnabled(env))return;
 const constrained=kind==='clients'||kind==='campaigns';
 const checkPack=packWork.has(kind)&&env.TACIVORA_PASSATION_PACK==='true';
 if(!constrained&&!checkPack)return;
 const active=kind==='clients'?activeClient:activeCampaign;
 const newActive=constrained&&active(data)&&(!previous||!active(previous));
 if(!newActive&&!checkPack)return;
 const cap=await capacity(db,tenant,env);
 if(cap.plan==='pack'&&!cap.canCreate)stop('Le Pack a pris fin. Les dossiers existants restent consultables et exportables.');
 if(!newActive)return;
 if(cap.plan==='pack'&&cap.pack&&kind==='campaigns'&&!previous){
  const key='pack-campaign:'+cap.pack.sessionId;
  const marker=await db.query("insert into tacivora_private.records(id,kind,tenant,payload) values($1,'billing_pack_campaign',$2,'{}') on conflict(id) do nothing",[key,tenant]);
  if(!marker.rowCount)stop('Ce Pack couvre une seule passation.');
 }
 const rows=await db.query('select payload from tacivora_private.records where tenant=$1 and kind=$2',[tenant,kind]);
 assertCapacity(cap,kind,rows.rows.filter(r=>active(r.payload)).length);
}
export async function enforceMemberCapacity(db,tenant,email,env=process.env){
 if(!limitsEnabled(env))return;
 const cap=await capacity(db,tenant,env);
 const r=await db.query(`select (select count(*) from tacivora_private.members where tenant=$1 and active) + (select count(distinct lower(i.email)) from tacivora_private.invitations i where i.tenant=$1 and i.used_at is null and i.revoked_at is null and i.expires>now() and lower(i.email)<>lower($2) and not exists(select 1 from tacivora_private.members m where m.tenant=$1 and m.active and lower(m.email)=lower(i.email))) as used`,[tenant,email]);
 assertCapacity(cap,'users',Number(r.rows[0].used));
}
