import test from 'node:test';
import assert from 'node:assert/strict';
import {connectionConfig,createConnections} from '../server/connections.mjs';
const user={tenant:'cabinet'},base={tenantId:'cabinet',clientId:'dossier',provider:'gmail',credentialEnv:'GMAIL_TEST',labelId:'Label_42'};
const creds={clientId:'app',clientSecret:'secret',refreshToken:'refresh'};
const env={TACIVORA_CONNECTIONS:JSON.stringify([base]),GMAIL_TEST:JSON.stringify(creds)};
test('configuration is scoped and public status exposes no credentials',()=>{
 const api=createConnections({config:()=>connectionConfig(env)});assert.equal(api.status(user,'dossier').find(c=>c.provider==='gmail').configured,true);
 assert(!JSON.stringify(api.status(user,'dossier')).includes('secret'));assert.equal(api.status({tenant:'other'},'dossier').some(c=>c.configured),false);
 assert.throws(()=>api.prepare(user,'other','gmail'));assert.throws(()=>api.prepare(user,'dossier','unknown'));
 const prepared=api.prepare(user,'dossier','gmail');env.GMAIL_TEST=JSON.stringify({...creds,refreshToken:'new'});assert.throws(()=>api.recheck(user,'dossier',prepared));env.GMAIL_TEST=JSON.stringify(creds);
});
test('Gmail renews the token, restricts label and decodes MIME',async()=>{
 const calls=[];const raw=Buffer.from('Subject: Reprise\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nJulie transmet les justificatifs vendredi.').toString('base64url');
 const api=createConnections({config:()=>connectionConfig(env),fetcher:async(url,options)=>{calls.push({url,options});return Response.json(url.includes('/token')?{access_token:'access'}:url.includes('?format=raw')?{labelIds:['Label_42'],raw}:{messages:[{id:'abc'}]})}});
 const docs=await api.read(api.prepare(user,'dossier','gmail'));assert.equal(docs.length,1);assert.match(docs[0].content,/Julie/);assert.match(calls[1].url,/labelIds=Label_42/);assert.equal(calls[2].options.headers.Authorization,'Bearer access');assert.equal(calls[2].options.redirect,'error');
 const revoked=createConnections({config:()=>connectionConfig(env),fetcher:async url=>Response.json(url.includes('/token')?{access_token:'access'}:url.includes('?format=raw')?{labelIds:[],raw}:{messages:[{id:'abc'}]})});await assert.rejects(()=>revoked.read(revoked.prepare(user,'dossier','gmail')),/libellé/);
});
test('Pennylane binds requests to a company and rejects provider errors',async()=>{
 const config=()=>[{...base,provider:'pennylane',companyId:'123',ready:true,credentials:{accessToken:'key'}}];let headers;
 const api=createConnections({config,fetcher:async(url,opts)=>{headers=opts.headers;return Response.json({items:[{id:7,invoice_number:'A-7',amount:'42.00',currency:'EUR'}]})}});
 const docs=await api.read(api.prepare(user,'dossier','pennylane'));assert.equal(headers['X-Company-Id'],'123');assert.match(docs[0].content,/42.00/);
 const broken=createConnections({config,fetcher:async()=>new Response('secret remote error',{status:401})});await assert.rejects(()=>broken.read(broken.prepare(user,'dossier','pennylane')),e=>!e.message.includes('secret')&&e.message.includes('Accès refusé'));
});
test('Microsoft uses Graph with renewed application token for both drives',async()=>{
 for(const provider of ['sharepoint','onedrive']){
  const config=()=>[{...base,provider,ready:true,driveId:'drive',folderId:'folder',credentials:{directoryId:'directory',applicationId:'app',applicationSecret:'secret'}}];
  const api=createConnections({config,fetcher:async(url,opts)=>{
   if(url.includes('/token'))return Response.json({access_token:'access'});
   assert.equal(opts.headers.Authorization,'Bearer access');
   if(url.includes('/children'))return Response.json({value:[{id:'file',name:'procedure.txt',size:50,file:{},eTag:'one'}]});
   if(url.endsWith('/content'))return new Response('Procédure de collecte des justificatifs du vendredi.');
   return Response.json({eTag:'one'});
  }});assert.equal((await api.read(api.prepare(user,'dossier',provider))).length,1);
 }
});
