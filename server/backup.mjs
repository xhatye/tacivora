import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';

const tables=['tenants','members','records','invitations'];
const snapshotTables=snapshot=>snapshot?.format==='tacivora-private-v2'?[...tables,'rate_limits']:snapshot?.format==='tacivora-private-v1'?tables:[];
function validate(snapshot){const names=snapshotTables(snapshot);if(!names.length||!names.every(t=>Array.isArray(snapshot.tables?.[t])))throw new Error('Contenu de sauvegarde invalide.');return names}
const order=table=>table==='rate_limits'?'key':'id';
const checksum=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function keyBytes(key){if(!/^[a-f0-9]{64}$/i.test(key||''))throw new Error('TACIVORA_BACKUP_KEY doit contenir 32 octets aléatoires en hexadécimal.');return Buffer.from(key,'hex')}
export async function captureSnapshot(pool,tenant){
 const db=await pool.connect();
 try{await db.query('begin isolation level repeatable read read only');const data={};for(const table of tenant?tables:[...tables,'rate_limits']){const scope=tenant?' where '+(table==='tenants'?'id':'tenant')+'=$1':'';data[table]=(await db.query('select * from tacivora_private.'+table+scope+' order by '+order(table),tenant?[tenant]:[])).rows}await db.query('commit');return {format:tenant?'tacivora-private-v1':'tacivora-private-v2',createdAt:new Date().toISOString(),scope:tenant?'one-cabinet':'all-cabinets',tables:data}}
 catch(e){await db.query('rollback');throw e}finally{db.release()}
}
export function sealSnapshot(snapshot,key){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',keyBytes(key),iv);cipher.setAAD(Buffer.from('tacivora-private-v1'));
 const encrypted=Buffer.concat([cipher.update(JSON.stringify(snapshot),'utf8'),cipher.final()]);
 return {format:'tacivora-encrypted-v1',algorithm:'AES-256-GCM',keyId:createHash('sha256').update(keyBytes(key)).digest('hex').slice(0,16),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:encrypted.toString('base64')};
}
export function openSnapshot(envelope,key){
 if(envelope?.format!=='tacivora-encrypted-v1'||envelope.algorithm!=='AES-256-GCM')throw new Error('Format de sauvegarde inconnu.');
 const decipher=createDecipheriv('aes-256-gcm',keyBytes(key),Buffer.from(envelope.iv,'base64'));decipher.setAAD(Buffer.from('tacivora-private-v1'));decipher.setAuthTag(Buffer.from(envelope.tag,'base64'));
 const result=JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext,'base64')),decipher.final()]).toString('utf8'));
 validate(result);return result;
}
// Rehearsal only: temporary tables in this connection, always rolled back.
// No command here can replace the live schema or restore Clerk identities.
export async function rehearseSnapshot(pool,snapshot){
 const names=validate(snapshot);
 const db=await pool.connect(),counts={};try{await db.query('begin');for(const table of names){const target='tacivora_restore_'+table;await db.query('create temporary table '+target+' (like tacivora_private.'+table+' including defaults including constraints) on commit drop');await db.query('insert into '+target+' select * from jsonb_populate_recordset(null::'+target+',$1::jsonb)',[JSON.stringify(snapshot.tables[table])]);const rows=(await db.query('select * from '+target+' order by '+order(table))).rows;if(checksum(rows)!==checksum(snapshot.tables[table]))throw new Error('Écart de restauration : '+table);counts[table]=rows.length}return {verified:true,temporaryTablesOnly:true,counts}}finally{await db.query('rollback');db.release()}
}

// Committed application restore, only into an empty, explicitly named recovery database.
// This cannot overwrite the live `postgres` database or restore external Clerk identities.
export async function restoreIntoRecoveryDatabase(pool,snapshot){
 const names=validate(snapshot);if(snapshot.scope==='one-cabinet')throw new Error('Une copie complète est requise pour cet exercice.');
 const db=await pool.connect(),counts={};try{
  const name=(await db.query('select current_database() as name')).rows[0].name;
  if(!/^tacivora_recovery_[a-f0-9]{16}$/.test(name))throw new Error('Cible refusée : base de reprise isolée uniquement.');
  await db.query('begin');for(const table of [...tables,'rate_limits'])if(Number((await db.query('select count(*) from tacivora_private.'+table)).rows[0].count)!==0)throw new Error('La cible de reprise doit être vide.');
  for(const table of names){await db.query('insert into tacivora_private.'+table+' select * from jsonb_populate_recordset(null::tacivora_private.'+table+',$1::jsonb)',[JSON.stringify(snapshot.tables[table])]);const rows=(await db.query('select * from tacivora_private.'+table+' order by '+order(table))).rows;if(checksum(rows)!==checksum(snapshot.tables[table]))throw new Error('Écart de reprise : '+table);counts[table]=rows.length}
  await db.query('commit');return {committed:true,counts,externalAccountsRestored:false};
 }catch(e){await db.query('rollback');throw e}finally{db.release()}
}
