import {createHash,randomUUID} from 'node:crypto';
import policy from '../shared/real-features-policy.json' with {type:'json'};
import {aiProcessor} from './gemini-provider.mjs';
import {fail,payload,requireRole} from './cloud-store.mjs';

export const REAL_FEATURES_POLICY=policy;
export const REAL_FEATURES_HASH=createHash('sha256').update(JSON.stringify(policy)).digest('hex');
export async function realFeatureState(store,user,realCabinetAllowed){
 const supported=aiProcessor()==='cloudflare-google';
 const eligible=supported&&Boolean(await realCabinetAllowed?.(store,user));
 if(!eligible)return {eligible:false,enabled:false,policyHash:REAL_FEATURES_HASH,version:policy.version};
 const agreement=await store.get('data-agreement:'+user.tenant,'data-agreement',user.tenant);
 const consent=await store.get('real-features:'+user.tenant,'real-feature-consents',user.tenant);
 const enabled=eligible&&!!agreement?.receiptId&&consent?.enabled===true&&consent.policyHash===REAL_FEATURES_HASH&&
  consent.agreementReceiptId===agreement.receiptId&&consent.processor===aiProcessor();
 return {eligible,enabled,policyHash:REAL_FEATURES_HASH,version:policy.version};
}
export async function requireDossierFeatures(store,user,dossier,realCabinetAllowed){
 if(dossier.dataScope==='fictional')return;
 if(dossier.dataScope!=='real')fail('La nature de ce dossier doit être précisée avant d’utiliser ces outils.',403);
 if(!(await realFeatureState(store,user,realCabinetAllowed)).enabled)fail('Activez l’IA, la dictée et les connecteurs des dossiers réels dans les paramètres du cabinet. Un cabinet autorisé et l’annexe de traitement sont nécessaires.',403);
}
export function registerRealFeatures(app,{tenantWork,realCabinetAllowed}){
 app.patch('/api/settings/real-features',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  requireRole(user,['admin']);
  if(typeof req.body.enabled!=='boolean')fail('Choisissez l’état des outils du cabinet.');
  const state=await realFeatureState(store,user,realCabinetAllowed);
  const id='real-features:'+user.tenant,old=await store.get(id,'real-feature-consents',user.tenant);
  if(req.body.enabled){
   if(!state.eligible)fail('L’abonnement, l’accord principal et la mise en service du cabinet doivent être validés.',403);
   if(req.body.accepted!==true||req.body.authorized!==true||req.body.policyHash!==REAL_FEATURES_HASH||req.body.policyVersion!==policy.version)fail('Lisez et acceptez la version actuelle de l’annexe pour le cabinet.',409);
   const agreement=await store.get('data-agreement:'+user.tenant,'data-agreement',user.tenant);
   if(!agreement?.receiptId)fail('Acceptez d’abord l’accord de traitement du cabinet.',409);
   const value={enabled:true,processor:aiProcessor(),policyHash:REAL_FEATURES_HASH,agreementReceiptId:agreement.receiptId,actorId:user.id,acceptedAt:new Date().toISOString(),policy};
   await store.put('real-feature-receipts',user.tenant,null,value,'real-features-receipt:'+randomUUID());
   if(old)await store.update(old,old.version,value);else await store.put('real-feature-consents',user.tenant,null,value,id);
   const settings=(await store.list('ai-settings',user.tenant))[0];
   const ai={...(settings?payload(settings):{}),enabled:true,processor:aiProcessor(),acknowledgedBy:user.id,acknowledgedAt:value.acceptedAt,realFeaturesReceipt:value.policyHash};
   if(settings)await store.update(settings,settings.version,ai);else await store.put('ai-settings',user.tenant,null,ai);
  }else if(old)await store.update(old,old.version,{...payload(old),enabled:false,disabledAt:new Date().toISOString(),disabledBy:user.id});
  await store.audit(user,req.body.enabled?'Outils des dossiers réels autorisés':'Outils des dossiers réels désactivés',policy.version);
  return realFeatureState(store,user,realCabinetAllowed);
 })));
}
