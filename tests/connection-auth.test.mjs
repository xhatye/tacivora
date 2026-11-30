import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {createConnectionAuth} from '../server/connection-auth.mjs';
import {createConnectionScope} from '../server/connection-scope.mjs';
const user={id:'manager',tenant:'cabinet'},client='dossier';
function store(){const rows=new Map();return {rows,async get(id,kind,tenant){const row=rows.get(id);return row?.kind===kind&&row.tenant===tenant?structuredClone(row):null},async put(kind,tenant,client,data,id){const row={...data,id,tenant,client,kind,version:1};rows.set(id,row);return structuredClone(row)},async update(row,version,data){assert.equal(rows.get(row.id).version,version);const next={...data,id:row.id,tenant:row.tenant,client:row.client,kind:row.kind,version:version+1};rows.set(row.id,next);return structuredClone(next)},async audit(){}}}
function config(){return {TACIVORA_CONNECTION_KEY:randomBytes(32).toString('base64'),TACIVORA_MICROSOFT_CLIENT_ID:'app',TACIVORA_MICROSOFT_CLIENT_SECRET:'secret',APP_ORIGIN:'https://www.tacivora.com'}}

test('Gmail uses its own application, read-only consent, PKCE and encrypted refresh tokens',async()=>{
 const db=store(),env={...config(),TACIVORA_GOOGLE_CLIENT_ID:'google-app',TACIVORA_GOOGLE_CLIENT_SECRET:'google-secret'};let time=0;const calls=[];
 const auth=createConnectionAuth({env,now:()=>time,fetcher:async(url,options)=>{assert.equal(url,'https://oauth2.googleapis.com/token');calls.push(options.body);return Response.json({access_token:'gmail-private',refresh_token:'gmail-refresh',expires_in:3600})}});
 const url=new URL((await auth.start(db,user,client,'gmail')).url);
 assert.equal(url.origin,'https://accounts.google.com');assert.equal(url.searchParams.get('client_id'),'google-app');assert.equal(url.searchParams.get('scope'),'https://www.googleapis.com/auth/gmail.readonly');assert.equal(url.searchParams.get('access_type'),'offline');assert.equal(url.searchParams.get('prompt'),'consent');
 const pending=await auth.consume(db,user,url.searchParams.get('state'));await auth.save(db,user,pending,await auth.complete(pending,'code'));
 assert.equal(calls[0].get('code_verifier'),pending.verifier);assert.equal(calls[0].get('client_secret'),'google-secret');
 assert(!JSON.stringify([...db.rows.values()]).includes('gmail-private'));assert.equal((await auth.status(db,user,client,'gmail')).configured,false);
 time=3600000;assert.equal((await auth.credentials(db,user,client,'gmail')).accessToken,'gmail-private');assert.equal(calls[1].get('refresh_token'),'gmail-refresh');
});

test('Gmail lists personal labels and verifies the selected label before saving its scope',async()=>{
 const calls=[],scope=createConnectionScope({fetcher:async(url,options)=>{calls.push(url);assert.equal(options.headers.Authorization,'Bearer token');return Response.json(url.endsWith('/labels')?{labels:[{id:'INBOX',type:'system',name:'Inbox'},{id:'Label_42',type:'user',name:'Reprise fictive'}]}:{id:'Label_42',type:'user',name:'Reprise fictive'})}});
 assert.deepEqual(await scope.browse('gmail','token'),{labels:[{id:'Label_42',name:'Reprise fictive'}]});
 assert.deepEqual(await scope.validate('gmail','token',{labelId:'Label_42'}),{labelId:'Label_42',name:'Reprise fictive'});
 await assert.rejects(scope.validate('gmail','token',{labelId:'INBOX'}),/libellé/);await assert.rejects(scope.validate('gmail','token',{labelId:'Label_../../evil'}),/libellé/);
 assert.equal(calls.length,2);assert(calls.every(url=>url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/labels')));
 const mismatch=createConnectionScope({fetcher:async()=>Response.json({id:'Label_other',type:'user',name:'Other'})});await assert.rejects(mismatch.validate('gmail','token',{labelId:'Label_42'}),/valide/);
});
test('OAuth binds a single-use authorization and PKCE to actor and cabinet; credentials are encrypted',async()=>{
 const db=store();let body;const auth=createConnectionAuth({env:config(),fetcher:async(url,options)=>{assert.equal(new URL(url).hostname,'login.microsoftonline.com');body=options.body;return Response.json({access_token:'access-private',refresh_token:'refresh-private',expires_in:3600})}});
 const url=new URL((await auth.start(db,user,client,'onedrive')).url),state=url.searchParams.get('state');
 assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.equal(url.searchParams.get('redirect_uri'),'https://www.tacivora.com/espace');
 await assert.rejects(auth.consume(db,{...user,id:'other'},state),/expiré/);await assert.rejects(auth.consume(db,{...user,tenant:'other'},state),/expiré/);
 const pending=await auth.consume(db,user,state);await assert.rejects(auth.consume(db,user,state),/expiré/);
 assert.equal(createHash('sha256').update(pending.verifier).digest('base64url'),url.searchParams.get('code_challenge'));
 await auth.save(db,user,pending,await auth.complete(pending,'code'));assert.equal(body.get('code_verifier'),pending.verifier);
 assert(!JSON.stringify([...db.rows.values()]).includes('access-private'));assert(!JSON.stringify([...db.rows.values()]).includes('refresh-private'));
 assert.equal((await auth.credentials(db,user,client,'onedrive')).accessToken,'access-private');
 assert.equal((await auth.status(db,user,client,'onedrive')).configured,false);
 await auth.setScope(db,user,client,'onedrive',{driveId:'drive',folderId:'folder',name:'Test'});const grant=await auth.credentials(db,user,client,'onedrive');
 await auth.recheck(db,user,client,'onedrive',grant.row.version);await auth.revoke(db,user,client,'onedrive');
 await assert.rejects(auth.recheck(db,user,client,'onedrive',grant.row.version),/changé/);await assert.rejects(auth.credentials(db,user,client,'onedrive'),/Connectez/);
});
test('expired consent and stale callbacks cannot restore a disconnected account',async()=>{
 const db=store();let time=0;const auth=createConnectionAuth({env:config(),now:()=>time});
 const first=new URL((await auth.start(db,user,client,'sharepoint')).url);time=600001;await assert.rejects(auth.consume(db,user,first.searchParams.get('state')),/expiré/);
 const second=new URL((await auth.start(db,user,client,'sharepoint')).url);const pending=await auth.consume(db,user,second.searchParams.get('state'));
 await auth.revoke(db,user,client,'sharepoint');
 // A tombstone also cancels an authorization that started before any grant existed.
 await assert.rejects(auth.save(db,user,pending,{access:'token',refresh:'refresh',expires:900000}),/changé/);
});
test('refresh rotates the token once; encrypted grants cannot move to another dossier',async()=>{
 const db=store();let count=0;const auth=createConnectionAuth({env:config(),now:()=>100000,fetcher:async(url,options)=>{count++;assert.equal(options.body.get('refresh_token'),'old');return Response.json({access_token:'new',refresh_token:'rotated',expires_in:3600})}});
 await auth.save(db,user,{client,provider:'onedrive'},{access:'old-access',refresh:'old',expires:0});
 assert.equal((await auth.credentials(db,user,client,'onedrive')).accessToken,'new');await auth.credentials(db,user,client,'onedrive');assert.equal(count,1);
 const original=[...db.rows.values()].find(row=>row.kind==='connection-grants');await auth.save(db,user,{client:'other',provider:'onedrive'},{access:'other',expires:999999});
 const other=[...db.rows.values()].find(row=>row.client==='other');db.rows.set(other.id,{...other,encrypted:original.encrypted});await assert.rejects(auth.credentials(db,user,'other','onedrive'),/nouveau/);
});
test('Pennylane scope rejects company mismatch and validates invoice read permission',async()=>{
 let calls=[];const scope=createConnectionScope({fetcher:async(url,options)=>{calls.push([url,options]);return Response.json(String(url).endsWith('/me')?{company:{id:42,name:'Test'}}:{items:[]})}});
 await assert.rejects(scope.validate('pennylane','token',{companyId:'43'}),/autre société/);assert.equal(calls.length,1);calls=[];
 assert.deepEqual(await scope.validate('pennylane','token',{companyId:'42'}),{companyId:'42',name:'Test'});assert.equal(calls.length,2);assert(calls.every(([,options])=>options.headers['X-Company-Id']==='42'&&options.redirect==='error'));
});
test('Microsoft browse uses fixed Graph endpoints, validates folders and rejects arbitrary site URLs',async()=>{
 const calls=[];const scope=createConnectionScope({fetcher:async url=>{calls.push(String(url));return Response.json(String(url).includes('children')?{value:[{id:'child',name:'Dossier',folder:{}},{id:'file',name:'ignore',file:{}}]}:String(url).includes('/sites/')?{id:'site'}:{id:'root',name:'Documents',folder:{}})}});
 await assert.rejects(scope.browse('sharepoint','token',{siteUrl:'https://evil.example/sites/test'}),/adresse/);assert.equal(calls.length,0);
 const result=await scope.browse('onedrive','token',{driveId:'drive'});assert.equal(result.folders.length,1);assert.equal(result.current.id,'root');assert(calls.every(url=>url.startsWith('https://graph.microsoft.com/v1.0/')));
 await assert.rejects(scope.validate('onedrive','token',{driveId:'drive',folderId:'../bad'}),/invalide/);
});

test('existing 32-byte hex encryption keys are accepted without rotating encrypted grants',async()=>{
 const key=randomBytes(32),db=store();const base64=createConnectionAuth({env:{...config(),TACIVORA_CONNECTION_KEY:key.toString('base64')}}),hex=createConnectionAuth({env:{...config(),TACIVORA_CONNECTION_KEY:key.toString('hex')}});
 assert.equal(hex.keyReady(),true);await base64.save(db,user,{client,provider:'onedrive'},{access:'same-key',expires:Date.now()+3600000});assert.equal((await hex.credentials(db,user,client,'onedrive')).accessToken,'same-key');
 assert.equal(createConnectionAuth({env:{...config(),TACIVORA_CONNECTION_KEY:'bad'}}).keyReady(),false);
});
