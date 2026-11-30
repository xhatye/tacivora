// Capacity checks run inside the same transaction and tenant lock as the mutation.
export const PLAN_LIMITS={essentiel:{users:5,clients:30,campaigns:1},equipe:{users:15,clients:100,campaigns:3}};
export const DISCOVERY_LIMITS={users:5,clients:3,campaigns:1};
export const limitsEnabled=(env=process.env)=>env.STRIPE_ENFORCE_LIMITS==='true'||env.STRIPE_MODE==='live';
export function planCapacity(billing,env=process.env){
 const mode=env.STRIPE_MODE||'test';
 if(billing?.mode===mode&&billing.paidAccess===true&&['active','trialing'].includes(billing.status)&&Object.hasOwn(PLAN_LIMITS,billing.plan))return {plan:billing.plan,limits:PLAN_LIMITS[billing.plan],canCreate:true};
 return {plan:'discovery',limits:DISCOVERY_LIMITS,canCreate:!billing||mode==='test'};
}
const stop=message=>{throw Object.assign(new Error(message),{status:402})};
export function assertCapacity(capacity,kind,used){
 if(!capacity.canCreate)stop('Votre abonnement ne permet plus de créer de nouveaux éléments. Consultez la facturation du cabinet.');
 if(!Number.isInteger(used)||used<0)throw new Error('Décompte d’utilisation invalide.');
 if(used>=capacity.limits[kind])stop('La limite de votre offre est atteinte : '+capacity.limits[kind]+' '+({users:'utilisateurs et invitations en cours',clients:'dossiers actifs',campaigns:'passations actives'}[kind])+'. Consultez la facturation du cabinet.');
}
export const activeCampaign=data=>!['clôturée','archivée'].includes(data.status);
export const activeClient=data=>!['archived','archivée','Archivé','Archivée'].includes(data.status);
async function capacity(db,tenant,env){
 await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[tenant]);
 const r=await db.query("select payload from tacivora_private.records where kind='billing' and tenant=$1 and id=$2",[tenant,'billing:'+tenant]);
 return planCapacity(r.rows[0]?.payload,env);
}
export async function enforceRecordCapacity(db,kind,tenant,data,previous,env=process.env){
 if(!limitsEnabled(env)||!['clients','campaigns'].includes(kind))return;
 const active=kind==='clients'?activeClient:activeCampaign;
 if(!active(data)||(previous&&active(previous)))return;
 const cap=await capacity(db,tenant,env);
 const rows=await db.query('select payload from tacivora_private.records where tenant=$1 and kind=$2',[tenant,kind]);
 assertCapacity(cap,kind,rows.rows.filter(r=>active(r.payload)).length);
}
export async function enforceMemberCapacity(db,tenant,email,env=process.env){
 if(!limitsEnabled(env))return;
 const cap=await capacity(db,tenant,env);
 const r=await db.query(`select (select count(*) from tacivora_private.members where tenant=$1 and active) + (select count(distinct lower(i.email)) from tacivora_private.invitations i where i.tenant=$1 and i.used_at is null and i.revoked_at is null and i.expires>now() and lower(i.email)<>lower($2) and not exists(select 1 from tacivora_private.members m where m.tenant=$1 and m.active and lower(m.email)=lower(i.email))) as used`,[tenant,email]);
 assertCapacity(cap,'users',Number(r.rows[0].used));
}
