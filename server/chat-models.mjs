import {createHash,randomUUID} from 'node:crypto';
import {fail,requireRole} from './cloud-store.mjs';

const catalog=[
 ['gpt-5.6-luna','GPT-5.6 Luna','OpenAI'],
 ['gpt-5.6-terra','GPT-5.6 Terra','OpenAI'],
 ['claude-sonnet-5-5','Claude Sonnet 5.5','Anthropic'],
 ['claude-opus-5-5','Claude Opus 5.5','Anthropic'],
 ['Qwen/Qwen3.5-35B-A3B','Qwen 3.5','Private'],
 ['deepseek-ai/DeepSeek-V3.2','DeepSeek V3.2','Private']
];
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function https(value){
 try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash)return u.href}catch{}
}
export function catalogFor(plan,env=process.env){
 if(!['essentiel','equipe','groupe'].includes(plan))return [];
 let config;try{config=JSON.parse(env.TACIVORA_CHAT_MODELS||'{}')}catch{return []}
 return catalog.flatMap(([id,label,provider])=>{
  const settings=config?.[provider],allowed=settings?.plans?.[plan]?.[id];
  const endpoint=provider==='OpenAI'?'https://api.openai.com/v1/chat/completions':provider==='Anthropic'?'https://api.anthropic.com/v1/messages':https(settings?.endpoint);
  const policyUrl=https(settings?.policyUrl),version=settings?.version;
  const key=env['TACIVORA_'+provider.toUpperCase()+'_API_KEY'];
  if(allowed!==true||!endpoint||!policyUrl||!key?.trim()||typeof version!=='string'||!version.trim())return [];
  const host=new URL(endpoint).hostname;
  // Global API endpoints do not guarantee EU execution.
  const eu=provider==='Private'&&settings.verifiedRegion==='EU';
  return [{id,label,provider,eu,host,version,policyUrl,policyHash:sha([id,provider,endpoint,policyUrl,version,eu]),endpoint,key}];
 });
}
export async function paidPlan(store,tenant,env=process.env){
 const row=await store.get('billing:'+tenant,'billing',tenant);
 if(!['live','test'].includes(row?.mode)||row.mode!==(env.STRIPE_MODE||'test')||row?.paidAccess!==true||row.multipleSubscriptions||row.status!=='active'||row.riskReview)return null;
 return ['essentiel','equipe','groupe'].includes(row.plan)?row.plan:null;
}
const consentId=tenant=>'model-consent:'+sha(tenant);
export async function modelAccess(store,user,env=process.env){
 if(!env.TACIVORA_CHAT_MODELS)return [];
 const models=catalogFor(await paidPlan(store,user.tenant,env),env);
 if(!models.length)return [];
 const agreement=await store.get('data-agreement:'+user.tenant,'data-agreement',user.tenant);
 const features=await store.get('real-features:'+user.tenant,'real-feature-consents',user.tenant);
 if(!agreement?.receiptId||!features?.enabled||features.agreementReceiptId!==agreement.receiptId)return [];
 const receipt=await store.get(consentId(user.tenant),'model-consents',user.tenant);
 const euOnly=receipt?.euOnly===true;
 return models.map(({endpoint,key,...option})=>{
  const binding=sha([user.tenant,option.policyHash,agreement.receiptId,features.version,features.policyHash]);
  const enabled=(!euOnly||option.eu)&&receipt?.allowed?.[option.id]===binding;
  return {...option,binding,enabled,euOnly,revision:receipt?.version??0};
 });
}
export function registerModelConsent(app,tenantWork,access){
 app.patch('/api/settings/chat-model',async(req,res)=>res.json(await tenantWork(req.accountId,async(_db,store,user)=>{
  requireRole(user,['admin']);
  const {changes,euOnly,revision,accepted}=req.body??{};
  if(!Array.isArray(changes)||changes.length>catalog.length||typeof euOnly!=='boolean'||new Set(changes.map(c=>c?.modelId)).size!==changes.length)fail('Choix invalide.');
  const id=consentId(user.tenant),old=await store.get(id,'model-consents',user.tenant);
  if(revision!==(old?.version??0))fail('Les modèles ont changé. Actualisez les paramètres.',409);
  const state=await access(store,user);
  if(!state.realDataEnabled||!state.chatModels?.length)fail('Modèles supplémentaires indisponibles.',403);
  const allowed=Object.fromEntries(state.chatModels.filter(m=>m.enabled&&(!euOnly||m.eu)).map(m=>[m.id,m.binding]));
  const decisions=changes.map(change=>{
   const option=state.chatModels.find(m=>m.id===change?.modelId);
   if(!option||typeof change.enabled!=='boolean'||change.binding!==option.binding)fail('Autorisation du cabinet à renouveler.',403);
   if(change.enabled){
    if(accepted!==true||euOnly&&!option.eu)fail('Autorisation du cabinet requise.',403);
    allowed[option.id]=option.binding;
   }else delete allowed[option.id];
   return {modelId:option.id,enabled:change.enabled,host:option.host,policyUrl:option.policyUrl,policyVersion:option.version};
  });
  const record={euOnly,allowed,decisions,actorId:user.id,at:new Date().toISOString()};
  if(old)await store.update(old,old.version,record);
  else await store.put('model-consents',user.tenant,null,record,id);
  await store.put('model-receipts',user.tenant,null,record,'model-receipt:'+randomUUID());
  await store.audit(user,'Autorisations des modèles IA modifiées','Chat',Object.keys(allowed).join(', '));
  return {euOnly};
 })));
}
export function selectChatModel(state,id){
 if(id===undefined||id===state.model)return state.model;
 if(!state.realDataEnabled||!state.cabinetEnabled||!state.chatModels?.some(m=>m.enabled&&(!m.euOnly||m.eu)&&m.id===id))fail('Ce modèle n’est pas autorisé pour ce cabinet.',403);
 return id;
}
export function providerAdapter(id,env=process.env,send=fetch){
 const model=['essentiel','equipe','groupe'].flatMap(plan=>catalogFor(plan,env)).find(m=>m.id===id);
 if(!model)fail('Modèle indisponible.',503);
 return async({system,prompt,schema,maxOutputTokens})=>{
  const instructions=system+'\nRéponds uniquement en JSON valide, sans Markdown. Respecte ce schéma : '+JSON.stringify(schema);
  const headers={'Content-Type':'application/json'},messages=[{role:'user',content:prompt}];
  const body={model:id,messages};
  if(model.provider==='Anthropic'){
   headers['x-api-key']=model.key;headers['anthropic-version']='2023-06-01';
   Object.assign(body,{system:instructions,max_tokens:maxOutputTokens});
  }else{
   headers.Authorization='Bearer '+model.key;
   messages.unshift({role:'system',content:instructions});
   body.response_format={type:'json_object'};
   if(model.provider==='OpenAI')Object.assign(body,{max_completion_tokens:maxOutputTokens+1000,store:false});
   else body.max_tokens=maxOutputTokens;
  }
  const response=await send(model.endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(35000),headers,body:JSON.stringify(body)});
  if(!response.ok)fail('Le modèle sélectionné est indisponible. Réessayez ou choisissez un autre modèle.',503);
  const data=await response.json();
  const usage=model.provider==='Anthropic'
    ?{inputTokens:(data.usage?.input_tokens??NaN)+(data.usage?.cache_read_input_tokens??0)+(data.usage?.cache_creation_input_tokens??0),outputTokens:data.usage?.output_tokens}
    :{inputTokens:data.usage?.prompt_tokens,outputTokens:data.usage?.completion_tokens};
  if(data.stop_reason==='max_tokens'||data.choices?.[0]?.finish_reason==='length')throw Error('Incomplete output');
  const raw=model.provider==='Anthropic'?data.content?.find(c=>c.type==='text')?.text:data.choices?.[0]?.message?.content;
  if(typeof raw!=='string'||raw.length>64000)throw Error('Invalid output');
  return {output:JSON.parse(raw),usage};
 };
}
