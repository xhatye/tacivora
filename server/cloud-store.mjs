import {enforceRecordCapacity,limitsEnabled} from './plan-limits.mjs';
import pg from 'pg';
import {randomUUID} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';

let pool;
function readPostgresCa(){
  const sourceCertificate=new URL('./certs/supabase-ca.crt',import.meta.url);
  const certificate=existsSync(sourceCertificate)?sourceCertificate:resolve('server/certs/supabase-ca.crt');
  return readFileSync(certificate,'utf8');
}
export function database(){
  if(!pool){
    const raw=process.env.POSTGRES_URL;if(!raw)throw new Error('Base partagée non configurée.');
    const url=new URL(raw);url.searchParams.delete('sslmode');url.searchParams.delete('sslaccept');url.searchParams.delete('pgbouncer');url.searchParams.delete('connection_limit');
    const ca=process.env.TACIVORA_POSTGRES_CA||readPostgresCa();
    const isEdge=process.env.TACIVORA_HOSTING_PROVIDER==='supabase';
    pool=new pg.Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca},max:isEdge?2:4,connectionTimeoutMillis:15000,idleTimeoutMillis:isEdge?1000:5000,allowExitOnIdle:true});
  }
  return pool;
}
export const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function text(value,max=5000){if(typeof value!=='string'||!value.trim()||value.length>max)fail('Le texte est vide ou trop long.');return value.trim()}
export const unpack=row=>row?{...row.payload,id:row.id,tenant:row.tenant,client:row.client,version:row.version,created:new Date(row.created).toISOString(),updated:new Date(row.updated).toISOString()}:null;
export const payload=row=>{const{id,tenant,client,version,created,updated,...rest}=row;return rest};
export class CloudStore{
  constructor(connection){this.db=connection}
  async member(id,tenant){return (await this.db.query("select * from tacivora_private.members where id=$1 and tenant=$2 and active",[id,tenant])).rows[0]||null}
  async portfolioMembers(tenant){return (await this.db.query('select id,name,email,role,access,active from tacivora_private.members where tenant=$1 and active',[tenant])).rows}
  async get(id,kind,tenant){return unpack((await this.db.query('select * from tacivora_private.records where id=$1 and kind=$2 and tenant=$3',[id,kind,tenant])).rows[0])}
  async list(kind,tenant){return (await this.db.query('select * from tacivora_private.records where kind=$1 and tenant=$2 order by created desc,id',[kind,tenant])).rows.map(unpack)}
  async put(kind,tenant,client,data,id=randomUUID()){await enforceRecordCapacity(this.db,kind,tenant,data);return unpack((await this.db.query('insert into tacivora_private.records(id,kind,tenant,client,payload) values($1,$2,$3,$4,$5) returning *',[id,kind,tenant,client,JSON.stringify(data)])).rows[0])}
  async update(row,expected,data){if(limitsEnabled()){const kind=(await this.db.query('select kind from tacivora_private.records where id=$1 and tenant=$2',[row.id,row.tenant])).rows[0]?.kind;await enforceRecordCapacity(this.db,kind,row.tenant,data,row);}if(!Number.isInteger(expected))fail('Version de modification requise.',409);const result=await this.db.query('update tacivora_private.records set payload=$1,version=version+1,updated=now() where id=$2 and tenant=$3 and version=$4 returning *',[JSON.stringify(data),row.id,row.tenant,expected]);if(!result.rowCount)fail('Ce contenu a changé. Actualisez avant de réessayer.',409);return unpack(result.rows[0])}
  async remove(id,kind,tenant){await this.db.query('delete from tacivora_private.records where id=$1 and kind=$2 and tenant=$3',[id,kind,tenant])}
  async audit(user,action,target,detail=''){return this.put('audit',user.tenant,null,{actor:user.name,actorId:user.id,action,target,detail})}
}
export function publicMember(row){return {id:row.id,tenant:row.tenant,name:row.name,email:row.email,role:row.role,access:row.access,initials:row.name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase(),version:row.version,active:row.active}}
export function requireRole(user,roles){if(!roles.includes(user.role))fail('Votre rôle ne permet pas cette action.',403)}
export function canAccess(user,client){return !!client&&client.tenant===user.tenant&&(user.role==='admin'||user.access.includes(client.id))}
export async function checkAccess(store,user,id,kind='clients'){
  const row=await store.get(id,kind,user.tenant);if(!row)fail('Élément introuvable ou non accessible.',404);
  const client=kind==='clients'?row:await store.get(row.client,'clients',user.tenant);if(!canAccess(user,client))fail('Élément introuvable ou non accessible.',404);return row;
}
export async function transaction(callback){const connection=await database().connect();try{await connection.query('begin');const result=await callback(connection,new CloudStore(connection));await connection.query('commit');return result}catch(e){await connection.query('rollback');throw e}finally{connection.release()}}
