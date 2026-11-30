import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createStore} from '../server/store.mjs';
import {createApp} from '../server/app.mjs';
import {randomBytes} from 'node:crypto';

test('Microsoft OAuth callback, folder selection and delegated import work through authenticated routes',async()=>{
 const vars=['TACIVORA_CONNECTION_KEY','TACIVORA_MICROSOFT_CLIENT_ID','TACIVORA_MICROSOFT_CLIENT_SECRET'],previous=vars.map(key=>process.env[key]),original=globalThis.fetch;
 process.env.TACIVORA_CONNECTION_KEY=randomBytes(32).toString('base64');process.env.TACIVORA_MICROSOFT_CLIENT_ID='test-app';process.env.TACIVORA_MICROSOFT_CLIENT_SECRET='test-secret';
 globalThis.fetch=(url,options)=>{
  if(String(url).startsWith('https://login.microsoftonline.com/'))return Promise.resolve(Response.json({access_token:'delegated-token',refresh_token:'refresh-token',expires_in:3600}));
  if(String(url).startsWith('https://graph.microsoft.com/')){assert.equal(options.headers.Authorization,'Bearer delegated-token');return Promise.resolve(String(url).endsWith('/content')?new Response('Consigne fictive de collecte des pièces tous les vendredis.'):Response.json(String(url).includes('/children')?{value:[{id:'document',name:'procedure.txt',size:60,file:{},eTag:'one'}]}:String(url).includes('eTag')?{eTag:'one'}:{id:'folder',folder:{},name:'Reprise'}))}
  return original(url,options);
 };
 const store=createStore(':memory:'),server=createApp(store).listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port+'/api';
 async function call(path,cookie,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{...(cookie?{Cookie:cookie}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}}
 try{
  const admin=(await call('/demo',null,{persona:'user-lea'})).cookie,reader=(await call('/demo',null,{persona:'user-thomas'})).cookie;
  const row=store.get('client-atelier','clients');store.update(row.id,'clients',row.tenant,row.version,{...row,dataScope:'fictional'});
  const start=await call('/clients/client-atelier/connections/onedrive/authorize',admin,{});assert.equal(start.status,200);
  const state=new URL(start.body.url).searchParams.get('state');const body={code:'authorization-code',state};
  assert.equal((await call('/connections/complete',reader,body)).status,409);
  const complete=await call('/connections/complete',admin,body);assert.equal(complete.status,200,JSON.stringify(complete.body));assert.equal(complete.body.clientId,'client-atelier');
  assert.equal((await call('/connections/complete',admin,body)).status,409);
  assert.equal((await call('/clients/client-atelier/connections/onedrive/sync',admin,{})).status,409);
  assert.equal((await call('/clients/client-atelier/connections/onedrive/scope',admin,{driveId:'drive',folderId:'folder'})).status,200);
  const result=await call('/clients/client-atelier/connections/onedrive/sync',admin,{});assert.equal(result.status,200,JSON.stringify(result.body));assert.equal(result.body.documents[0].status,'imported');
  await call('/clients/client-atelier/connections/onedrive/disconnect',admin,{});assert.equal((await call('/clients/client-atelier/connections/onedrive/sync',admin,{})).status,409);
 }finally{globalThis.fetch=original;vars.forEach((key,index)=>{if(previous[index]===undefined)delete process.env[key];else process.env[key]=previous[index]});server.close();await once(server,'close');store.close()}
});

test('Pennylane key route verifies company, encrypts credentials, imports and disconnects',async()=>{
 const previous=process.env.TACIVORA_CONNECTION_KEY,original=globalThis.fetch;process.env.TACIVORA_CONNECTION_KEY=randomBytes(32).toString('base64');let reads=0;
 globalThis.fetch=(url,options)=>String(url).startsWith('https://app.pennylane.com/')?(reads++,Promise.resolve(Response.json(String(url).endsWith('/me')?{company:{id:42,name:'Cabinet test'}}:{items:[{id:123,invoice_number:'TEST-123',amount:'50.00'}]}))):original(url,options);
 const store=createStore(':memory:'),server=createApp(store).listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port+'/api';
 async function call(path,cookie,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{...(cookie?{Cookie:cookie}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}}
 try{
  const admin=(await call('/demo',null,{persona:'user-lea'})).cookie,reader=(await call('/demo',null,{persona:'user-thomas'})).cookie;
  const row=store.get('client-atelier','clients');store.update(row.id,'clients',row.tenant,row.version,{...row,dataScope:'fictional'});
  const key={companyId:'42',accessToken:'test-private-api-key-at-least-20'};
  assert.equal((await call('/clients/client-atelier/connections/pennylane/key',reader,key)).status,403);assert.equal(reads,0);
  assert.equal((await call('/clients/client-atelier/connections/pennylane/key',admin,{...key,companyId:'43'})).status,409);
  assert.equal((await call('/clients/client-atelier/connections/pennylane/key',admin,key)).status,200);
  assert(!JSON.stringify(store.list('connection-grants','demo-conseil')).includes(key.accessToken));
  const status=await call('/clients/client-atelier/connections',admin);assert.equal(status.body.find(x=>x.provider==='pennylane').configured,true);assert(!JSON.stringify(status.body).includes(key.accessToken));
  assert.equal((await call('/clients/client-atelier/connections/pennylane/sync',admin,{})).body.documents[0].status,'imported');
  const state=await call('/state',admin);assert(!JSON.stringify(state.body).includes(key.accessToken));assert(!JSON.stringify(state.body).includes('connection-grants'));
  assert.equal((await call('/clients/client-atelier/connections/pennylane/disconnect',admin,{})).status,200);const count=reads;
  assert.equal((await call('/clients/client-atelier/connections/pennylane/sync',admin,{})).status,409);assert.equal(reads,count);
 }finally{globalThis.fetch=original;if(previous===undefined)delete process.env.TACIVORA_CONNECTION_KEY;else process.env.TACIVORA_CONNECTION_KEY=previous;server.close();await once(server,'close');store.close()}
});
test('connection routes enforce roles and dossier scope; repeated reads create no duplicates',async()=>{
 const prior=process.env.TACIVORA_CONNECTIONS,secret=process.env.TEST_CONNECTOR_KEY,original=globalThis.fetch;
 process.env.TACIVORA_CONNECTIONS=JSON.stringify([{tenantId:'demo-conseil',clientId:'client-atelier',provider:'pennylane',companyId:'42',credentialEnv:'TEST_CONNECTOR_KEY'}]);process.env.TEST_CONNECTOR_KEY=JSON.stringify({accessToken:'private-key'});let reads=0;
 globalThis.fetch=(url,options)=>String(url).startsWith('https://app.pennylane.com/')?(reads++,Promise.resolve(Response.json({items:[{id:123,invoice_number:'DEMO-123',date:'2026-11-28',amount:'45.00',currency:'EUR'}]}))):original(url,options);
 const store=createStore(':memory:'),server=createApp(store).listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port+'/api';
 async function call(path,cookie,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{...(cookie?{Cookie:cookie}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}}
 try{
  const admin=(await call('/demo',null,{persona:'user-lea'})).cookie,reader=(await call('/demo',null,{persona:'user-thomas'})).cookie;
  const client=store.get('client-atelier','clients');store.update(client.id,'clients',client.tenant,client.version,{...client,dataScope:'fictional'});
  const status=await call('/clients/client-atelier/connections',admin);assert.equal(status.status,200,JSON.stringify(status.body));assert.equal(status.body.find(x=>x.provider==='pennylane').configured,true);assert(!JSON.stringify(status.body).includes('private-key'));
  assert.equal((await call('/clients/client-atelier/connections',reader)).status,403);
  assert.equal((await call('/clients/missing/connections/pennylane/sync',admin,{})).status,404);assert.equal(reads,0);
  assert.equal((await call('/clients/client-atelier/connections/gmail/sync',admin,{})).status,503);assert.equal(reads,0);
  const one=await call('/clients/client-atelier/connections/pennylane/sync',admin,{});assert.equal(one.status,200);assert.equal(one.body.documents[0].status,'imported');
  const two=await call('/clients/client-atelier/connections/pennylane/sync',admin,{});assert.equal(two.status,200);assert.equal(two.body.documents[0].status,'unchanged');assert.equal(one.body.documents[0].id,two.body.documents[0].id);assert.equal(reads,2);
 }finally{globalThis.fetch=original;if(prior===undefined)delete process.env.TACIVORA_CONNECTIONS;else process.env.TACIVORA_CONNECTIONS=prior;if(secret===undefined)delete process.env.TEST_CONNECTOR_KEY;else process.env.TEST_CONNECTOR_KEY=secret;server.close();await once(server,'close');store.close()}
});



test('Gmail authorization, label selection, import deduplication and disconnection work through the routes',async()=>{
 const vars=['TACIVORA_CONNECTION_KEY','TACIVORA_GOOGLE_CLIENT_ID','TACIVORA_GOOGLE_CLIENT_SECRET'],previous=vars.map(key=>process.env[key]),original=globalThis.fetch;
 process.env.TACIVORA_CONNECTION_KEY=randomBytes(32).toString('base64');process.env.TACIVORA_GOOGLE_CLIENT_ID='google-app';process.env.TACIVORA_GOOGLE_CLIENT_SECRET='google-secret';
 let labels=['Label_42'];const raw=Buffer.from('Subject: Reprise fictive\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nConsigne fictive : vérifier les justificatifs chaque vendredi.').toString('base64url');
 globalThis.fetch=(url,options)=>{
  const target=String(url);
  if(target==='https://oauth2.googleapis.com/token')return Promise.resolve(Response.json({access_token:'gmail-token',refresh_token:'gmail-refresh',expires_in:3600}));
  if(target.startsWith('https://gmail.googleapis.com/')){
   assert.equal(options.headers.Authorization,'Bearer gmail-token');
   if(target.endsWith('/labels'))return Promise.resolve(Response.json({labels:[{id:'Label_42',type:'user',name:'Reprise fictive'}]}));
   if(target.endsWith('/labels/Label_42'))return Promise.resolve(Response.json({id:'Label_42',type:'user',name:'Reprise fictive'}));
   if(target.includes('/messages?')){assert.equal(new URL(target).searchParams.get('labelIds'),'Label_42');return Promise.resolve(Response.json({messages:[{id:'abc123'}]}))}
   if(target.endsWith('/messages/abc123?format=raw'))return Promise.resolve(Response.json({raw,labelIds:labels}));
   throw Error('Unexpected Google request: '+target);
  }
  return original(url,options);
 };
 const store=createStore(':memory:'),server=createApp(store).listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port+'/api';
 async function call(path,cookie,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{...(cookie?{Cookie:cookie}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}}
 try{
  const admin=(await call('/demo',null,{persona:'user-lea'})).cookie,reader=(await call('/demo',null,{persona:'user-thomas'})).cookie;
  const row=store.get('client-atelier','clients');store.update(row.id,'clients',row.tenant,row.version,{...row,dataScope:'fictional'});
  const path='/clients/client-atelier/connections/gmail';
  assert.equal((await call(path+'/authorize',reader,{})).status,403);
  const start=await call(path+'/authorize',admin,{});assert.equal(start.status,200);assert.equal(new URL(start.body.url).hostname,'accounts.google.com');
  const body={state:new URL(start.body.url).searchParams.get('state'),code:'google-code'};
  assert.equal((await call('/connections/complete',admin,body)).status,200);
  assert.equal((await call('/connections/complete',admin,body)).status,409);
  assert.equal((await call(path+'/sync',admin,{})).status,409);
  assert.equal((await call(path+'/browse',admin,{})).body.labels[0].id,'Label_42');
  assert.equal((await call(path+'/scope',admin,{labelId:'INBOX'})).status,400);
  assert.equal((await call(path+'/scope',admin,{labelId:'Label_42'})).status,200);
  const first=await call(path+'/sync',admin,{});assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(first.body.documents[0].status,'imported');
  const second=await call(path+'/sync',admin,{});assert.equal(second.body.documents[0].status,'unchanged');assert.equal(second.body.documents[0].id,first.body.documents[0].id);
  labels=['INBOX'];assert.equal((await call(path+'/sync',admin,{})).status,409);
  const status=await call('/clients/client-atelier/connections',admin);assert(!JSON.stringify(status.body).includes('gmail-token'));
  await call(path+'/disconnect',admin,{});assert.equal((await call(path+'/sync',admin,{})).status,409);
 }finally{globalThis.fetch=original;vars.forEach((key,index)=>{if(previous[index]===undefined)delete process.env[key];else process.env[key]=previous[index]});server.close();await once(server,'close');store.close()}
});
