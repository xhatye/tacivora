import {createHash} from 'node:crypto';
import {aiTierChoices,selectAiTierModel,reserveTextInference,reconcileTextInference} from './ai-tier-catalog.mjs';

// This seam deliberately accepts synthetic fixtures only. Production routes do not
// import it, and merely enabling an AI account, relay or plan cannot turn it on.
const VERSION='synthetic-read-only-chat-v1';
const DEFAULT='starter';
const scopes=new Set(['fictional']);
const tiers=new Set([DEFAULT,'standard','premium']);
const id=value=>typeof value==='string'&&value.length>0&&value.length<=128;
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const denied=(message='Les modèles supplémentaires ne sont pas autorisés pour ce dossier.',status=403)=>{
 const error=Error(message);error.status=status;throw error;
};

function trusted(context){
 const actor=context?.actor,dossier=context?.dossier;
 return context?.deployment==='isolated-test'&&context?.syntheticFixtureVerified===true
   &&context?.operatorOptIn===true&&context?.readOnly===true&&
   context?.requestAccountingReady===true&&context?.tokenAccountingReady===true&&
   context?.purpose==='chat'&&context.aiEnabled===true&&
   id(actor?.id)&&id(actor?.tenantId)&&id(dossier?.id)&&
   actor.tenantId===dossier.tenantId&&scopes.has(dossier.dataScope)&&
   dossier.accessVerified===true&&dossier.aiAuthorized===true&&id(context?.accessVersion);
}

function revisionFor(context,available){
 // Do not leak IDs for providers or their policy URLs/tokens to the browser.
 // A revision is a freshness check, not a credential: every choice is also
 // recalculated on the server from the current actor, scope and policy.
 return hash([VERSION,context.actor.id,context.actor.tenantId,context.actor.role,
  context.dossier.id,context.accessVersion,context.plan,available.map(({id:tier})=>{
   const modelId=selectAiTierModel(tier,context);
   const adapter=context.supportedModels.find(row=>row.modelId===modelId);
   const receipt=context.optIn.find(row=>row.modelId===modelId);
   return [tier,adapter.policyRevision,receipt.receiptId??null];
  })]);
}

export function previewChatModels(context){
 if(!trusted(context))return undefined;
 const available=aiTierChoices(context).filter(x=>x.available&&tiers.has(x.id));
 // Must not turn the default off or reinterpret an account without current
 // availability. At least one real selectable alternative is necessary.
 if(available.length<2||!available.some(x=>x.id===DEFAULT))return undefined;
 return {protocol:VERSION,scopeId:context.dossier.id,
  revision:revisionFor(context,available),defaultOption:DEFAULT,
  options:available.map(({id,label})=>({id,label}))};
}

export function authorizeChatModelChoice(choice,context){
 const possible=previewChatModels(context);
 if(!possible||!choice||typeof choice!=='object'||Array.isArray(choice)||
    Object.keys(choice).sort().join(',')!=='id,revision,scopeId'||
    !tiers.has(choice.id)||choice.scopeId!==possible.scopeId)denied();
 if(choice.revision!==possible.revision)denied('Les autorisations du modèle ont changé. Actualisez le dossier.',409);
 if(!possible.options.some(row=>row.id===choice.id))denied();
 const modelId=selectAiTierModel(choice.id,context);
 if(!modelId)denied();
 return {modelId,id:choice.id,revision:possible.revision};
}

// Contract for integration tests on a disposable complete synthetic fixture:
// readContext() consumes no request-body authority. reserveAtomic() must
// atomically reserve *both* existing request quota and all named token windows
// under a server run ID and prevent duplicate acquisition. generateSynthetic
// is an injected local simulation, not Cloudflare/OpenAI/Anthropic network I/O.
// No method can mutate dossiers or apply ontology actions.
export async function executeSyntheticChatChoice({choice,runId,readContext,reserveAtomic,settle,generateSynthetic}){
 if(!id(runId)||![readContext,reserveAtomic,settle,generateSynthetic].every(x=>typeof x==='function'))denied();
 const initial=await readContext();
 const chosen=authorizeChatModelChoice(choice,initial);
 const reservation=reserveTextInference(chosen.modelId,initial.verifiedBound,initial.balances);
 if(!reservation)denied('Quota IA indisponible pour ce modèle.',429);
 const ledger={runId,tenantId:initial.actor.tenantId,modelId:chosen.modelId,...reservation};
 const receipt=await reserveAtomic(ledger);
 if(receipt?.acquired!==true||receipt.runId!==runId||receipt.tenantId!==initial.actor.tenantId||
   receipt.requestQuotaReserved!==true||receipt.tokensReserved!==true)denied('Quota IA indisponible pour ce modèle.',429);
 let provider;
 try { provider=await generateSynthetic({modelId:chosen.modelId,maxInputTokens:reservation.maxInputTokens,
                                        maxOutputTokens:reservation.maxOutputTokens}); }
 finally { await settle(receipt,reconcileTextInference(reservation,provider?.measurement)); }
 const fresh=authorizeChatModelChoice(choice,await readContext());
 if(fresh.modelId!==chosen.modelId||fresh.revision!==chosen.revision)denied('Les autorisations du modèle ont changé. Actualisez le dossier.',409);
 // Returning only a safe text field, never an action, context, provider ledger,
 // sending permission, or source from an unverified fixture.
 if(typeof provider?.answer!=='string'||!provider.answer.trim()||provider.answer.length>12000)
  denied('La réponse fictive n’a pas pu être vérifiée.',503);
 return {answer:provider.answer,simulation:true};
}
