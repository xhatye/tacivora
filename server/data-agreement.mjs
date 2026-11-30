import {createHash,randomUUID} from 'node:crypto';
import document from '../shared/data-agreement.json' with {type:'json'};
import {requireRole,fail} from './cloud-store.mjs';

export const AGREEMENT_DOCUMENT=document;
export const AGREEMENT_HASH=createHash('sha256').update(JSON.stringify(document)).digest('hex');
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const currentId=tenant=>'data-agreement:'+tenant;
function field(value,label,max=200){if(typeof value!=='string'||!value.trim()||value.trim().length>max||/[\u0000-\u001f<>]/.test(value))fail(label+' : valeur manquante ou invalide.');return value.trim()}
export function agreementProfile(body){
 const legalName=field(body.legalName,'Nom légal',160),address=field(body.address,'Adresse professionnelle',300),representative=field(body.representative,'Représentant',120),privacyEmail=field(body.privacyEmail,'Contact des données',254).toLowerCase(),scope=field(body.scope,'Périmètre',600);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(privacyEmail))fail('Adresse de contact invalide.');
 const registration=typeof body.registration==='string'?body.registration.trim().replaceAll(' ',''):'';
 if(registration&&!/^\d{9}(?:\d{5})?$/.test(registration))fail('Indiquez un SIREN à neuf chiffres ou un SIRET à quatorze chiffres.');
 return {legalName,address,representative,privacyEmail,registration,scope};
}
export function registerDataAgreement(app,{tenantWork}){
 app.get('/api/data-agreement',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
  requireRole(user,['admin']);const agreement=await store.get(currentId(user.tenant),'data-agreement',user.tenant);
  const tenant=(await db.query('select name from tacivora_private.tenants where id=$1',[user.tenant])).rows[0];
  return {version:document.version,documentHash:AGREEMENT_HASH,documentPath:'/accord-traitement',cabinetName:tenant?.name||'',representative:user.name,privacyEmail:user.email,agreement,current:agreement?.documentHash===AGREEMENT_HASH,realDataAllowed:false};
 })));
 app.post('/api/data-agreement/accept',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
  requireRole(user,['admin']);
  if(req.body.accepted!==true||req.body.authorized!==true)fail('Confirmez votre habilitation et votre acceptation explicite.');
  if(req.body.documentVersion!==document.version||req.body.documentHash!==AGREEMENT_HASH)fail('L’accord a changé. Actualisez-le avant de l’accepter.',409);
  const profile=agreementProfile(req.body.profile||{}),fingerprint=hash({profile,documentHash:AGREEMENT_HASH});
  const existing=await store.get(currentId(user.tenant),'data-agreement',user.tenant);
  if(existing?.fingerprint===fingerprint)return {agreement:existing,reused:true,realDataAllowed:false};
  if((existing?.version??null)!==req.body.expectedVersion)fail('L’accord a été modifié. Actualisez avant de continuer.',409);
  const receiptId='data-agreement-receipt:'+randomUUID();
  const accepted={profile,documentVersion:document.version,documentHash:AGREEMENT_HASH,fingerprint,acceptedAt:new Date().toISOString(),actor:{id:user.id,name:user.name,email:user.email},receiptId};
  await store.put('data-agreement-receipts',user.tenant,null,{...accepted,document},receiptId);
  const agreement=existing?await store.update(existing,existing.version,accepted):await store.put('data-agreement',user.tenant,null,accepted,currentId(user.tenant));
  await store.audit(user,'Accord de traitement accepté',document.version);
  return {agreement,reused:false,realDataAllowed:false};
 })));
 app.get('/api/data-agreement/receipt',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
  requireRole(user,['admin']);const agreement=await store.get(currentId(user.tenant),'data-agreement',user.tenant);
  const receipt=agreement&&await store.get(agreement.receiptId,'data-agreement-receipts',user.tenant);
  if(!receipt)fail('Aucun reçu disponible.',404);
  return {receipt};
 })));
}
