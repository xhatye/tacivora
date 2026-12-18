import {aiPeriods,cabinetAiUsage} from './ai-usage.mjs';
import {paidPlan,providerAdapter,selectChatModel} from './chat-models.mjs';
import {fail} from './cloud-store.mjs';
import {hash,callGatewayText} from './grounded-ai.mjs';
import {usesDirectGemini,callDirectGemini} from './gemini-provider.mjs';

export const weeklyTokens=Object.freeze({essentiel:750000,equipe:1500000,groupe:1500000});
function windowFor(tenant,namespace,at){
 const {week,weeklyReset}=aiPeriods(at);
 return {key:hash(JSON.stringify([namespace,'tokens',tenant,week])),resetAt:weeklyReset};
}
export async function accountUsage(db,store,user,namespace='production',at=new Date()){
 const limit=weeklyTokens[await paidPlan(store,user.tenant)];
 if(!limit)return cabinetAiUsage(db,user.tenant,namespace,at);
 const {key,resetAt}=windowFor(user.tenant,namespace,at);
 const row=(await db.query('select count from tacivora_private.rate_limits where key=$1',[key])).rows[0];
 const used=Number(row?.count??0),remaining=Math.max(0,limit-used);
 return {unit:'tokens',quotas:[],windows:[{kind:'weekly',limit,used,remaining,saturated:remaining===0,resetAt}]};
}

// Upper bound for tokenized UTF-8 input plus protocol framing and response.
// Requests reserve under the cabinet lock, never while waiting for a provider.
export function tokenHold(request,external){
 const bytes=Buffer.byteLength(JSON.stringify([request.system,request.prompt,request.schema]));
 const audio=request.audio?Math.ceil(request.audio.byteLength/32000)*32:0;
 return bytes+audio+512+(request.maxOutputTokens??3000)+(external?1000:0);
}
export function measured(usage){
 const input=usage?.inputTokens,output=usage?.outputTokens;
 if(!Number.isSafeInteger(input)||!Number.isSafeInteger(output)||input<0||output<0||input+output<1)return null;
 return input+output;
}
export async function reserveTokens(db,tenant,namespace,limit,hold,at=new Date()){
 const {key,resetAt}=windowFor(tenant,namespace,at);
 const row=await db.query(`insert into tacivora_private.rate_limits as budget(key,count,expires)
 select $1,$2::integer,$3::timestamptz where $2::integer <= $4::integer
 on conflict(key) do update set count=budget.count+excluded.count
 where budget.count+excluded.count <= $4::integer returning count`,[key,hold,resetAt,limit]);
 if(!row.rows.length)fail('Budget hebdomadaire insuffisant pour cette demande. Réduisez le contexte ou réessayez après le renouvellement du '+resetAt.slice(0,10)+'.',429);
 return key;
}

export function accountBudget({tenantWork,namespace='production',legacy,access,base=usesDirectGemini()?callDirectGemini:callGatewayText,adapter=providerAdapter}){
 return async(db,tenant,store,accountId,modelId)=>{
  const plan=await paidPlan(store,tenant);
  if(!plan){await legacy(db,tenant,namespace);return}
  const limit=weeklyTokens[plan];
  return async request=>{
   const {key,hold,external}=await tenantWork(accountId,async(conn,current,actor)=>{
    if(actor.tenant!==tenant||await paidPlan(current,tenant)!==plan)fail('Abonnement ou cabinet modifié.',409);
    const state=await access(current,actor);
    const id=selectChatModel(state,modelId);
    if(request.modelId!==id)fail('Le modèle a changé. Actualisez le chat.',409);
    const external=id!==state.model;
    const hold=tokenHold(request,external);
    const key=await reserveTokens(conn,tenant,namespace,limit,hold);
    return {key,hold,external};
   });
   const generate=external?adapter(modelId):base;
   // If the provider times out or cannot report usage, retain the reservation.
   const result=await generate(request);
   const count=measured(result.usage);
   if(count!==null&&count!==hold)await tenantWork(accountId,async(conn,_store,actor)=>{
    if(actor.tenant!==tenant)fail('Cabinet modifié.',409);
    await conn.query('update tacivora_private.rate_limits set count=greatest(0,count+$2::integer) where key=$1',[key,count-hold]);
   });
   return result;
  };
 };
}
