import assert from 'node:assert/strict';
import test from 'node:test';
import {AI_TIER_CANDIDATES} from '../server/ai-tier-catalog.mjs';
import {previewChatModels,authorizeChatModelChoice,executeSyntheticChatChoice} from '../server/chat-model-selection.mjs';

function fixture(){
 const A=AI_TIER_CANDIDATES;
 return {
  deployment:'isolated-test',syntheticFixtureVerified:true,operatorOptIn:true,readOnly:true,requestAccountingReady:true,
  tokenAccountingReady:true,purpose:'chat',aiEnabled:true,accessVersion:'fictional-active-membership:v1',plan:'equipe',
  actor:{id:'actor-a',tenantId:'cab-a',role:'manager'},
  dossier:{id:'dossier-a',tenantId:'cab-a',dataScope:'fictional',aiAuthorized:true,accessVerified:true},
  supportedModels:A.map(t=>({modelId:t.modelId,ready:true,processor:'workers-ai',policyRevision:'terms-v1'})),
  optIn:A.map(t=>({modelId:t.modelId,receiptId:'fixture-'+t.id,active:true,tenantId:'cab-a',policyRevision:'terms-v1'})),
  policy:A.map(t=>({modelId:t.modelId,tier:t.id,enabled:t.id!=='premium',eligiblePlans:['equipe'],policyRevision:'terms-v1'})),
  usage:A.map(t=>({modelId:t.modelId,enforced:true})),
  verifiedBound:{verified:true,maxInputTokens:5000,maxOutputTokens:1000},
  balances:{tenantDaily:10000,tenantMonthly:10000,accountDaily:10000,accountMonthly:10000,modelMonthly:10000}
 };
}
function asRequest(ctx,id='standard'){
 const grant=previewChatModels(ctx);assert.ok(grant);
 return {id,scopeId:grant.scopeId,revision:grant.revision};
}
test('supported and metered tiers are projected only on the synthetic opted-in cabinet',()=>{
 const ctx=fixture(),list=previewChatModels(ctx);
 assert.deepEqual(list.options.map(x=>x.id),['starter','standard']);
 assert.equal(list.defaultOption,'starter');
 assert.equal(list.scopeId,'dossier-a');
 assert(!JSON.stringify(list).includes('@cf/'));
 for(const mutation of [
  c=>{c.deployment='production'},c=>{c.syntheticFixtureVerified=false},c=>{c.operatorOptIn=false},
  c=>{c.dossier.dataScope='real'},c=>{c.dossier.tenantId='cab-b'},c=>{c.dossier.accessVerified=false},
  c=>{c.dossier.aiAuthorized=false},c=>{c.purpose='voice'},c=>{c.tokenAccountingReady=false},
  c=>{c.plan='discovery'},c=>{c.policy[1].enabled=false},c=>{c.usage[1].enforced=false}
 ]){
  const fresh=fixture();mutation(fresh);assert.equal(previewChatModels(fresh),undefined);
 }
});
test('raw model IDs, extra fields, stale grants and foreign dossiers are rejected',()=>{
 const ctx=fixture(),choice=asRequest(ctx);
 assert.equal(authorizeChatModelChoice(choice,ctx).modelId,AI_TIER_CANDIDATES[1].modelId);
 for(const wrong of [
  {...choice,id:AI_TIER_CANDIDATES[1].modelId},
  {...choice,id:'premium'},
  {...choice,scopeId:'dossier-b'},
  {...choice,provider:'OpenAI'}
 ])assert.throws(()=>authorizeChatModelChoice(wrong,ctx),{status:403});
 const fresh=fixture();fresh.accessVersion='fictional-active-membership:v2';
 assert.throws(()=>authorizeChatModelChoice(choice,fresh),{status:409});
 const second=fixture();second.actor.id='actor-b';
 assert.throws(()=>authorizeChatModelChoice(choice,second),{status:409});
});
test('atomic request accounting plus verified token budget; no result or answer for revoked access',async()=>{
 const ctx=fixture(),choice=asRequest(ctx),reserved=new Set(),measured=[],engine=[];
 const initial={choice,runId:'test-run',readContext:async()=>ctx,
  reserveAtomic:async input=>{
   assert.equal(input.tenantId,'cab-a');assert.equal(input.windows.length,5);assert(input.reserveMicros>0);
   if(reserved.has(input.runId))return {acquired:false};
   reserved.add(input.runId);
   return {acquired:true,runId:input.runId,tenantId:input.tenantId,requestQuotaReserved:true,tokensReserved:true};
  },
  settle:async(receipt,outcome)=>measured.push([receipt.runId,outcome.state]),
  generateSynthetic:async({modelId,maxInputTokens,maxOutputTokens})=>{
   engine.push(modelId);assert.equal(maxInputTokens,5000);assert.equal(maxOutputTokens,1000);
   return {answer:'Réponse fictive',actions:['must not be shown'],measurement:{verified:true,kind:'billable-text',
    inputTokens:1400,outputTokens:300,modelId}};
  }
 };
 const answer=await executeSyntheticChatChoice(initial);
 assert.deepEqual(answer,{answer:'Réponse fictive',simulation:true});
 await assert.rejects(executeSyntheticChatChoice(initial),{status:429});
 assert.equal(engine.length,1);assert.deepEqual(measured,[['test-run','metered']]);
 const revoked={...initial,runId:'revoked',generateSynthetic:async args=>{
  const result=await initial.generateSynthetic(args);ctx.dossier.accessVerified=false;return result;
 }};
 await assert.rejects(executeSyntheticChatChoice(revoked),{status:403});
 assert.deepEqual(measured[1],['revoked','metered']);
});
test('no invocation when caps are unverifiable; unknown billed usage holds funds',async()=>{
 const ctx=fixture(),choice=asRequest(ctx),ledger=[],runs=[];
 const args={choice,runId:'limits-test',readContext:async()=>ctx,
  reserveAtomic:async row=>({acquired:true,runId:row.runId,tenantId:row.tenantId,requestQuotaReserved:true,tokensReserved:true}),
  settle:async(_receipt,m)=>ledger.push(m),
  generateSynthetic:async()=>{runs.push(true);return {answer:'Réponse fictive reçue'};}};
 ctx.verifiedBound.verified=false;
 await assert.rejects(executeSyntheticChatChoice(args),{status:429});
 assert.deepEqual(runs,[]);
 ctx.verifiedBound.verified=true;
 assert.equal((await executeSyntheticChatChoice(args)).simulation,true);
 assert.equal(ledger[0].state,'unknown');assert(ledger[0].heldMicros>0);assert.equal(ledger[0].releaseMicros,0);
});
