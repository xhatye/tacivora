import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {randomUUID} from 'node:crypto';

export function createStore(path=process.env.DATABASE_PATH || resolve('data/tacivora.sqlite')) {
  if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
  const db=new DatabaseSync(path);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
  db.exec(`CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, kind TEXT NOT NULL, tenant TEXT NOT NULL, client TEXT, version INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL, updated TEXT NOT NULL, payload TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS record_scope ON records(kind,tenant,client);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY);
    INSERT OR IGNORE INTO schema_version VALUES(1);`);
  const unpack=r=>r?{...JSON.parse(r.payload),id:r.id,tenant:r.tenant,client:r.client,version:r.version,created:r.created,updated:r.updated}:null;
  return {
    db,
    get(id,kind){return unpack(db.prepare('SELECT * FROM records WHERE id=? AND kind=?').get(id,kind))},
    list(kind,tenant){return db.prepare('SELECT * FROM records WHERE kind=? AND tenant=? ORDER BY created DESC').all(kind,tenant).map(unpack)},
    put(kind,tenant,client,payload,id=randomUUID()){
      const now=new Date().toISOString();
      db.prepare('INSERT INTO records(id,kind,tenant,client,payload,created,updated) VALUES(?,?,?,?,?,?,?)').run(id,kind,tenant,client,JSON.stringify(payload),now,now);
      return this.get(id,kind);
    },
    update(id,kind,tenant,expected,payload){
      const info=db.prepare('UPDATE records SET payload=?,version=version+1,updated=? WHERE id=? AND kind=? AND tenant=? AND version=?').run(JSON.stringify(payload),new Date().toISOString(),id,kind,tenant,expected);
      if(info.changes!==1)throw Object.assign(new Error('Ce contenu a été modifié. Rechargez la page avant de réessayer.'),{status:409});
      return this.get(id,kind);
    },
    delete(id,kind,tenant){db.prepare('DELETE FROM records WHERE id=? AND kind=? AND tenant=?').run(id,kind,tenant)},
    transaction(fn){db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}},
    audit(user,action,target,detail=''){return this.put('audit',user.tenant,null,{actor:user.name,actorId:user.id,action,target,detail})},
    close(){db.close()}
  }
}

export function publicUser(u){return {id:u.id,name:u.name,email:u.email,role:u.role,initials:u.initials,tenant:u.tenant,access:u.access,version:u.version}}
export function canAccess(user,client){return !!client && user.tenant===client.tenant && (user.access||[]).includes(client.id)}
export function checkAccess(store,user,id,kind='clients'){
  const row=store.get(id,kind);
  if(!row || row.tenant!==user.tenant)throw Object.assign(new Error('Élément introuvable ou non accessible.'),{status:404});
  const client=kind==='clients'?row:store.get(row.client,'clients');
  if(!canAccess(user,client))throw Object.assign(new Error('Élément introuvable ou non accessible.'),{status:404});
  return row;
}
export function requireRole(user,roles){if(!roles.includes(user.role))throw Object.assign(new Error('Votre rôle ne permet pas cette action.'),{status:403})}
export {normalize,tokens,answerFromSources} from './documentary.mjs';
