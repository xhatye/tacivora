export function localHandoverStore(store){return{portfolioMembers:async tenant=>store.list('users',tenant).filter(m=>m.active),member:async(id,tenant)=>{const m=store.get(id,'users');return m?.tenant===tenant&&m.active?m:null},get:async(id,kind,tenant)=>{const r=store.get(id,kind);return r?.tenant===tenant?r:null},list:async(kind,tenant)=>store.list(kind,tenant),put:async(kind,tenant,client,data,id)=>store.put(kind,tenant,client,data,id),update:async(row,version,data)=>store.update(row.id,row.kind||'',row.tenant,version,data),audit:async(...args)=>store.audit(...args)}}
// The legacy local store identifies a row by kind; obtain it from the SQL row.
export function localAdapter(store){
 const adapter=localHandoverStore(store);
 adapter.update=async(row,version,data)=>{const record=store.db.prepare('select kind from records where id=? and tenant=?').get(row.id,row.tenant);if(!record)throw Object.assign(new Error('Élément introuvable.'),{status:404});return store.update(row.id,record.kind,row.tenant,version,data)};
 adapter.grantNewClient=async(user,clientId)=>{
  const member=store.get(user.id,'users');
  const {id,tenant,client,version,created,updated,...profile}=member;
  store.update(id,'users',tenant,version,{...profile,access:[...new Set([...(profile.access||[]),clientId])]});
 };
 return adapter;
}
export function serializeLocalApi(app){let tail=Promise.resolve();app.use('/api',async(req,res,next)=>{const previous=tail;let release;tail=new Promise(r=>{release=r});await previous;let done=false;const finish=()=>{if(!done){done=true;release()}};res.once('finish',finish);res.once('close',finish);if(res.destroyed){finish();return}next()})}
