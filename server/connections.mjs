import {readAdditionalConnection} from './additional-connectors.mjs';
import {requireDossierFeatures} from './feature-access.mjs';
import {createHash} from 'node:crypto';
import PostalMime from 'postal-mime';
import {createMicrosoftConnector} from './microsoft-connector.mjs';
import {HandoverService} from './generated/handover-service.mjs';
import {fail} from './cloud-store.mjs';
import {createConnectionAuth} from './connection-auth.mjs';
import {createConnectionScope} from './connection-scope.mjs';
export const privateProviders=['sharepoint','onedrive','gmail','pennylane','googledrive','outlook'];
const hash=x=>createHash('sha256').update(JSON.stringify(x??null)).digest('hex');
const required={googledrive:['accessToken'],outlook:['accessToken'],sharepoint:['directoryId','applicationId','applicationSecret'],onedrive:['directoryId','applicationId','applicationSecret'],gmail:['clientId','clientSecret','refreshToken'],pennylane:['accessToken']};
export function connectionConfig(env=process.env){
 let rows;try{rows=JSON.parse(env.TACIVORA_CONNECTIONS||'[]')}catch{return []}
 if(!Array.isArray(rows))return [];
 return rows.filter(c=>c&&privateProviders.includes(c.provider)&&['tenantId','clientId','credentialEnv'].every(k=>typeof c[k]==='string'&&c[k].length>0&&c[k].length<250)&&/^[A-Z][A-Z0-9_]+$/.test(c.credentialEnv)).map(c=>{
  let credentials;try{credentials=JSON.parse(env[c.credentialEnv]||'{}')}catch{credentials={}}
  const scope=['googledrive','outlook'].includes(c.provider)?typeof c.folderId==='string'&&c.folderId.length>0:c.provider==='gmail'?typeof c.labelId==='string'&&/^Label_[a-zA-Z0-9_-]+$/.test(c.labelId):c.provider==='pennylane'?/^\d+$/.test(String(c.companyId)):['driveId','folderId'].every(k=>typeof c[k]==='string'&&c[k].length>0&&c[k].length<250);
  return {...c,credentials,ready:scope&&required[c.provider].every(k=>typeof credentials[k]==='string'&&credentials[k].length>0)};
 });
}
export function createConnections({config=connectionConfig,fetcher=fetch}={}){
 const find=(user,id,provider)=>config().find(c=>c.tenantId===user.tenant&&c.clientId===id&&c.provider===provider);
 async function json(url,options={}){
  const response=await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!response.ok)fail(response.status===401||response.status===403?'Accès refusé par le fournisseur. Renouvelez les autorisations.':response.status===429?'Le fournisseur demande de réessayer plus tard.':'Le fournisseur est temporairement indisponible.',response.status===429?429:502);
  const chunks=[];let size=0;const reader=response.body?.getReader();if(!reader)fail('Réponse fournisseur vide.',502);
  try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>2*1024*1024)fail('Réponse trop volumineuse. Réduisez le périmètre.',413);chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{fail('Réponse fournisseur invalide.',502)}
 }
 async function token(c){
  const v=c.credentials;
  if(v.accessToken)return v.accessToken;
  const microsoft=['sharepoint','onedrive'].includes(c.provider);
  if(microsoft&&!/^[a-zA-Z0-9.-]+$/.test(v.directoryId))fail('Identifiant Microsoft invalide.');
  const value=await json(microsoft?`https://login.microsoftonline.com/${encodeURIComponent(v.directoryId)}/oauth2/v2.0/token`:'https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(microsoft?{client_id:v.applicationId,client_secret:v.applicationSecret,grant_type:'client_credentials',scope:'https://graph.microsoft.com/.default'}:{client_id:v.clientId,client_secret:v.clientSecret,refresh_token:v.refreshToken,grant_type:'refresh_token'})});
  if(typeof value.access_token!=='string'||!value.access_token)fail('Autorisation fournisseur invalide.',502);return value.access_token;
 }
 return {
  status(user,id){return privateProviders.map(provider=>({provider,configured:!!find(user,id,provider)?.ready,readOnly:true}))},
  prepare(user,id,provider){if(!privateProviders.includes(provider))fail('Connecteur inconnu.',404);const c=find(user,id,provider);if(!c?.ready)fail('Configurez les accès du fournisseur pour ce dossier.',503);return {...c,fingerprint:hash(c)}},
  recheck(user,id,c){if(hash(find(user,id,c.provider))!==c.fingerprint)fail('La configuration a changé. Relancez la lecture.',409)},
  async read(c){
   if(['googledrive','outlook'].includes(c.provider))return readAdditionalConnection(c,{fetcher});
   const prefix=c.provider+':'+hash([c.tenantId,c.clientId,c.provider,c.driveId,c.folderId,c.labelId,c.companyId])+':';
   if(['sharepoint','onedrive'].includes(c.provider)){
    const microsoft=createMicrosoftConnector({fetcher,...(process.env.TACIVORA_HOSTING_PROVIDER==='supabase'?{supportedFormats:['txt','md']}:{}),tokenProvider:()=>token(c)});
    const result=await microsoft.read({...c,connector:'microsoft/'+c.provider,installationId:c.tenantId});
    return Object.assign(result.documents.map(doc=>({...doc,externalKey:prefix+hash(doc.externalKey)})),{skipped:result.skipped});
   }
   if(c.provider==='gmail'){
    const access=await token(c),headers={Authorization:'Bearer '+access};
    const base='https://gmail.googleapis.com/gmail/v1/users/me/messages';
    const list=await json(base+'?'+new URLSearchParams({labelIds:c.labelId,maxResults:'20'}),{headers});
    if(list.messages!==undefined&&!Array.isArray(list.messages))fail('Liste Gmail invalide.',502);
    const documents=[];
    for(const ref of (list.messages||[]).slice(0,20)){
     if(typeof ref.id!=='string'||!/^[a-zA-Z0-9_-]+$/.test(ref.id))fail('Message Gmail invalide.',502);
     const mail=await json(base+'/'+encodeURIComponent(ref.id)+'?format=raw',{headers});
     if(!Array.isArray(mail.labelIds)||!mail.labelIds.includes(c.labelId))fail('Le message a quitté le libellé autorisé. Relancez la lecture.',409);
     if(typeof mail.raw!=='string')fail('Message Gmail sans contenu.',502);
     const parsed=await PostalMime.parse(Buffer.from(mail.raw,'base64url'),{maxHeadersSize:32768,maxNestingDepth:12});
     const content=parsed.text?.trim();if(!content||content.length<20)continue;if(content.length>200000)fail('Message Gmail trop long.',413);
     documents.push({name:('Gmail · '+(parsed.subject||ref.id)).slice(0,180),type:'txt',content,externalKey:prefix+hash(ref.id)});
    }return documents;
   }
   const result=await json('https://app.pennylane.com/api/external/v2/supplier_invoices?limit=20',{headers:{Authorization:'Bearer '+c.credentials.accessToken,'X-Company-Id':String(c.companyId)}});
   if(!Array.isArray(result.items))fail('Liste Pennylane invalide.',502);
   return result.items.slice(0,20).map(row=>{
    if(!/^\d+$/.test(String(row.id)))fail('Facture Pennylane invalide.',502);
    const content=Object.entries({id:row.id,invoice_number:row.invoice_number,date:row.date,deadline:row.deadline,amount:row.amount,currency:row.currency,payment_status:row.payment_status}).filter(([,value])=>typeof value==='string'||typeof value==='number').map(([key,value])=>key+' : '+value).join('\n');
    return {name:('Pennylane · Facture fournisseur '+(row.invoice_number||row.id)).slice(0,180),type:'txt',content,externalKey:prefix+hash(row.id)};
   });
  }
 };
}
export function registerConnections(app,{work,connections=createConnections(),auth=createConnectionAuth(),scope=createConnectionScope(),realCabinetAllowed}){
 async function access(store,user,id){if(!['admin','manager'].includes(user.role))fail('Un responsable doit gérer les connexions.',403);const service=new HandoverService(store,user);const client=await service.client(id);await requireDossierFeatures(store,user,client,realCabinetAllowed);return service}
 app.get('/api/clients/:id/connections',async(req,res)=>res.json(await work(req,async(store,user)=>{await access(store,user,req.params.id);return Promise.all(connections.status(user,req.params.id).map(async row=>{const grant=await auth.status(store,user,req.params.id,row.provider);return {...row,...grant,configured:grant.revoked?false:grant.authorized?grant.configured:row.configured}}))})));
 app.post('/api/clients/:id/connections/:provider/authorize',async(req,res)=>res.json(await work(req,async(store,user)=>{await access(store,user,req.params.id);return auth.start(store,user,req.params.id,req.params.provider)})));
 app.post('/api/connections/complete',async(req,res)=>{
  const pending=await work(req,async(store,user)=>{const value=await auth.consume(store,user,req.body.state);await access(store,user,value.client);return value});
  const tokens=await auth.complete(pending,req.body.code);
  res.json(await work(req,async(store,user)=>{await access(store,user,pending.client);if(user.id!==pending.actorId)fail('Compte de connexion modifié.',409);await auth.save(store,user,pending,tokens);return {clientId:pending.client,provider:pending.provider}}));
 });
 app.post('/api/clients/:id/connections/:provider/disconnect',async(req,res)=>res.json(await work(req,async(store,user)=>{await access(store,user,req.params.id);if(!privateProviders.includes(req.params.provider))fail('Connexion inconnue.',404);return auth.revoke(store,user,req.params.id,req.params.provider)})));
 app.post('/api/clients/:id/connections/pennylane/key',async(req,res)=>{
  await work(req,async(store,user)=>{await access(store,user,req.params.id);if(!auth.keyReady())fail('Le chiffrement des connexions doit être configuré.',503)});
  const token=req.body.accessToken;if(typeof token!=='string'||token.length<20||token.length>8192||/\s/.test(token))fail('Clé Pennylane invalide.');
  const verified=await scope.validate('pennylane',token,{companyId:req.body.companyId});
  res.json(await work(req,async(store,user)=>{await access(store,user,req.params.id);await auth.saveKey(store,user,req.params.id,token,verified);return {ok:true}}));
 });
 app.post('/api/clients/:id/connections/:provider/browse',async(req,res)=>res.json(await work(req,async(store,user)=>{await access(store,user,req.params.id);const grant=await auth.credentials(store,user,req.params.id,req.params.provider);return scope.browse(req.params.provider,grant.accessToken,req.body)})));
 app.post('/api/clients/:id/connections/:provider/scope',async(req,res)=>res.json(await work(req,async(store,user)=>{await access(store,user,req.params.id);const grant=await auth.credentials(store,user,req.params.id,req.params.provider);const verified=await scope.validate(req.params.provider,grant.accessToken,req.body);await auth.setScope(store,user,req.params.id,req.params.provider,verified);return {ok:true}})));
 app.post('/api/clients/:id/connections/:provider/sync',async(req,res)=>{
  const prepared=await work(req,async(store,user)=>{await access(store,user,req.params.id);const status=await auth.status(store,user,req.params.id,req.params.provider);if(status.revoked)fail('Reconnectez le compte avant de lire ses documents.',409);if(!status.authorized)return connections.prepare(user,req.params.id,req.params.provider);if(!status.configured)fail('Choisissez le dossier ou la société à lire.',409);const grant=await auth.credentials(store,user,req.params.id,req.params.provider);return {tenantId:user.tenant,clientId:req.params.id,provider:req.params.provider,...grant.row.scope,credentials:{accessToken:grant.accessToken},grantVersion:grant.row.version}});
  const documents=await connections.read(prepared);
  if(documents.reduce((sum,doc)=>sum+doc.content.length,0)>600000)fail('Le lot dépasse la limite de texte. Réduisez le périmètre.',413);
  res.json(await work(req,async(store,user)=>{const service=await access(store,user,req.params.id);if(prepared.grantVersion!==undefined)await auth.recheck(store,user,req.params.id,req.params.provider,prepared.grantVersion);else connections.recheck(user,req.params.id,prepared);const result=documents.length?await service.importTexts(req.params.id,documents):{documents:[]};await store.audit(user,'Lecture du connecteur',req.params.id,req.params.provider+' · '+documents.length+' documents');return {...result,skipped:documents.skipped||[]}}));
 });
}
