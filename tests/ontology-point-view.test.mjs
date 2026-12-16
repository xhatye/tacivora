import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createStore} from '../server/store.mjs';
import {createApp} from '../server/app.mjs';

const reference = {id:'source-example',kind:'source',version:1};
const point = {title:'Vérifier le justificatif', owner:'Alex', ownerId:'former-member', due:null, status:'open',
  proofRefs:[reference], evidence:[{...reference,quote:'Extrait fictif plus long.'}],
  evidenceList:[{...reference,quote:'Extrait fictif plus long.'}], sourceIds:[reference.id]};
function display(row) {
  assert.equal(row.owner,'Alex');
  assert.equal(Object.hasOwn(row,'ownerId'),false, 'ordinary responses leave out the internal member ID');
  for(const field of ['proofRefs','evidence','evidenceList','sourceIds'])
    assert.equal(Object.hasOwn(row,field),false, 'ordinary responses leave out '+field);
}
async function serve(app,t) {
  const server = app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(() => new Promise(resolve => {server.close(resolve); server.closeAllConnections();}));
  return 'http://127.0.0.1:'+server.address().port+'/api';
}

test('local state, dossier export and point update never expose a former member ID',async t => {
  const store = createStore(':memory:');
  t.after(() => store.db.close());
  const base = await serve(createApp(store),t);
  const readerResponse = await fetch(base+'/demo',{method:'POST',headers:{'Content-Type':'application/json'}, body:JSON.stringify({persona:'user-thomas'})});
  const adminResponse = await fetch(base+'/demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({persona:'user-lea'})});
  const headers = res => ({cookie:res.headers.get('set-cookie').split(';')[0]});
  const {user} = await readerResponse.json();
  const row = store.put('points',user.tenant,'client-atelier',point);
  const status = await fetch(base+'/state',{headers:headers(readerResponse)});
  assert.equal(status.status,200);
  display((await status.json()).points.find(p=>p.id===row.id));
  const exported = await fetch(base+'/clients/client-atelier/export?format=json',{headers:headers(readerResponse)});
  assert.equal(exported.status,200);
  display((await exported.json()).points.find(p=>p.id===row.id));
  const changed = await fetch(base+'/points/'+row.id,{method:'PATCH',headers:{...headers(adminResponse),'Content-Type':'application/json'},
    body:JSON.stringify({version:row.version,status:'closed'})});
  assert.equal(changed.status,200);
  const closed = await changed.json(); display(closed); assert.equal(closed.status,'closed');
  assert.equal(store.get(row.id,'points').ownerId,point.ownerId);
});

test('browser-only demo point responses keep labels without adding member IDs',async t => {
  const {build} = await import('esbuild');
  const {outputFiles:[bundle]} = await build({entryPoints:['src/demo.ts'],bundle:true,write:false,format:'esm',logLevel:'silent',
    define:{'import.meta.env.VITE_TACIVORA_EDGE_URL':'""'}});
  const db = JSON.parse(await readFile(new URL('../src/demo-seed.json',import.meta.url),'utf8'));
  const id = 'projected-point', clientId = 'client-atelier', dataKey = 'tacivora:fictional-demo:v1';
  db.points.push({...point,id,client:clientId,tenant:db.users[0].tenant,version:1});
  const storage = entries => {const map=new Map(entries); return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};};
  const localStorage = storage([[dataKey,JSON.stringify(db)]]);
  const sessionStorage = storage([['tacivora:demo-persona:v1','user-lea']]);
  const globals = {localStorage,sessionStorage,window:{location:{pathname:'/demo'},localStorage,sessionStorage},
    document:{createElement:()=>({click(){}})}};
  const saved = Object.keys(globals).map(key => [key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  t.after(() => {for(const [key,descriptor] of saved) if(descriptor) Object.defineProperty(globalThis,key,descriptor); else delete globalThis[key];});
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true});
  let downloaded;
  t.mock.method(URL,'createObjectURL',blob => {downloaded=blob;return 'blob:fixture';});
  const {demoRequest,demoExport} = await import('data:text/javascript;base64,'+Buffer.from(bundle.contents).toString('base64'));
  display((await demoRequest('/state','GET')).points.find(p=>p.id===id));
  await demoExport(clientId,'json');
  display(JSON.parse(await downloaded.text()).points.find(p=>p.id===id));
  display(await demoRequest('/points/'+id,'PATCH',{version:1,status:'closed'}));
  assert.equal(JSON.parse(localStorage.getItem(dataKey)).points.find(p=>p.id===id).ownerId,point.ownerId);
});

const cloudUrl = process.env.ISOLATED_TEST_DATABASE_URL;
test('hosted routes keep the internal ID only in storage and the administrator’s full backup',{skip:!cloudUrl},async t => {
  // The fixture is deliberately limited to a disposable loopback database.
  assert.equal(new URL(cloudUrl).hostname,'127.0.0.1');
  assert.equal(process.env.POSTGRES_URL,cloudUrl);
  const {createCloudApp} = await import('../server/cloud-app.mjs');
  const {database,CloudStore} = await import('../server/cloud-store.mjs');
  const db=database(),store=new CloudStore(db);
  const tenant=randomUUID(),client=randomUUID(),admin=randomUUID(),reader=randomUUID(),inactive=randomUUID();
  t.after(async () => {
    for(const table of ['records','members','tenants']){
      await db.query('delete from tacivora_private.'+table+' where '+(table==='tenants'?'id':'tenant')+'=$1',[tenant]);
    }
    await db.end();
  });
  await db.query('insert into tacivora_private.tenants(id,name) values($1,$2)',[tenant,'Cabinet fictif']);
  await store.put('clients',tenant,null,{name:'Dossier illustratif'},client);
  async function add(id,role,active=true,name='Personne fictive') {
    await db.query('insert into tacivora_private.members(id,tenant,name,email,role,access,active) values($1,$2,$3,$4,$5,$6,$7)',
      [id,tenant,name,id+'@example.invalid',role,JSON.stringify([client]),active]);
  }
  await add(admin,'admin'); await add(reader,'reader'); await add(inactive,'contributor',false,'Alex');
  const row=await store.put('points',tenant,client,{...point,ownerId:inactive});
  const base=await serve(createCloudApp({authenticate:req=>req.get('x-qa-user')}),t);
  async function request(path,actor=reader,body) {
    const result=await fetch(base+path,{method:body?'PATCH':'GET',headers:{'x-qa-user':actor,origin:process.env.APP_ORIGIN||'https://tacivora.vercel.app','content-type':'application/json'},body:body&&JSON.stringify(body)});
    assert.equal(result.status,200);
    return result.json();
  }
  display((await request('/state')).points.find(p=>p.id===row.id));
  display((await request('/clients/'+client+'/export?format=json')).points.find(p=>p.id===row.id));
  const changed=await request('/points/'+row.id,admin,{version:row.version,status:'closed'});
  display(changed); assert.equal(changed.status,'closed');
  const stored=await store.get(row.id,'points',tenant);
  assert.equal(stored.ownerId,inactive);
  assert.deepEqual(stored.proofRefs,[reference]);
  assert.equal((await fetch(base+'/cabinet/export',{headers:{'x-qa-user':reader}})).status,403);
  assert.equal((await request('/cabinet/export',admin)).records.find(r=>r.id===row.id).payload.ownerId,inactive);
});
