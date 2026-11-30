import {requireRole,fail} from './cloud-store.mjs';
import {validatePilot} from './generated/pilot-metrics.mjs';

export function registerPilotReview(app,{tenantWork}){
 app.get('/api/pilot/review',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
  requireRole(user,['admin']);return {review:await store.get('pilot-review:'+user.tenant,'pilot-review',user.tenant)};
 })));
 app.put('/api/pilot/review',async(req,res)=>res.json(await tenantWork(req.accountId,async(db,store,user)=>{
  requireRole(user,['admin']);let data;try{data=validatePilot(req.body.review)}catch(e){fail(e.message)}
  const id='pilot-review:'+user.tenant,existing=await store.get(id,'pilot-review',user.tenant);
  if(!existing&&req.body.version!==null)fail('Actualisez le bilan avant de l’enregistrer.',409);
  const review=existing?await store.update(existing,req.body.version,data):await store.put('pilot-review',user.tenant,null,data,id);
  await store.audit(user,'Bilan d’essai enregistré','Essai du cabinet');return {review};
 })));
}
