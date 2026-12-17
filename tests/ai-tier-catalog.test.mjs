import assert from 'node:assert/strict';
import test from 'node:test';
import {AI_TIER_CANDIDATES,aiTierChoices,canManageAiTierPolicy,selectAiTierModel,estimateTextInference,reserveTextInference,reconcileTextInference} from '../server/ai-tier-catalog.mjs';
import {gemmaModel} from '../shared/workers-ai-models.mjs';

const [starter,standard,premium] = AI_TIER_CANDIDATES;
const tenantId='fictional-tenant';
const policyRevision='fictional-reviewed-policy-v1';
const provider = ({modelId}) => ({modelId,processor:'workers-ai',ready:true,policyRevision,realDataApproved:true});
const receipt = ({modelId}) => ({modelId,tenantId,policyRevision,active:true,realDataApproved:true});
const budget = ({modelId}) => ({modelId,enforced:true});
const ctx = {
  actor:{tenantId,role:'reader'},dossier:{tenantId,dataScope:'fictional',accessVerified:true,aiAuthorized:true},
  aiEnabled:true,purpose:'chat',plan:'discovery',supportedModels:[provider(starter)],optIn:[receipt(starter)],
  usage:[budget(starter)],policy:[],
};
const select=(tier,patch={})=>selectAiTierModel(tier,{...ctx,...patch});

test('Gemma 4 exact ID as proposed Starter, only configured consented and metered model selectable', () => {
  assert.equal(starter.modelId,gemmaModel.id);
  assert.deepEqual(aiTierChoices(ctx),[
    {id:'starter',title:'Starter',available:true,label:'Gemma 4 de Google'},
    {id:'standard',title:'Standard',available:false}, {id:'premium',title:'Premium',available:false},
  ]);
  assert.equal(select(undefined),gemmaModel.id);
  assert.equal(select('starter'),gemmaModel.id);
  assert.equal(select('standard'),null);
  assert.equal(select('premium'),null);
  assert.equal(select('gpt-5.6-luna'),null);
  assert.equal(select(premium.modelId),null,'reject a raw provider model injected into model selection');
  assert.equal(select('starter',{usage:[]}),null);
  assert.equal(select('starter',{supportedModels:[provider(starter),provider(starter)]}),null);
  assert.equal(select('starter',{supportedModels:[null,provider(starter)]}),gemmaModel.id);
  assert.equal(select('starter',{supportedModels:[null,{}]}),null);
  assert.equal(select('starter',{supportedModels:[{...provider(starter),ready:'true'}]}),null);
  assert.equal(select('starter',{supportedModels:[{...provider(starter),processor:'different-vendor'}]}),null);
});

test('additional candidates are fail-closed and never imply price/entitlement from Stripe labels', () => {
  const policies=[
    {...receipt(standard),tier:'standard',enabled:true,eligiblePlans:['essentiel','equipe']},
    {...receipt(premium),tier:'premium',enabled:true,eligiblePlans:['equipe']},
  ];
  const injected = {...ctx,supportedModels:AI_TIER_CANDIDATES.map(provider),optIn:AI_TIER_CANDIDATES.map(receipt),
    usage:AI_TIER_CANDIDATES.map(budget), policy:policies};
  assert.equal(selectAiTierModel('standard',injected),null);
  assert.equal(selectAiTierModel('premium',injected),null);
  assert.equal(selectAiTierModel('premium',{...injected,plan:'groupe'}),null);
  assert.equal(selectAiTierModel('standard',{...injected,plan:'essentiel'}),standard.modelId);
  assert.equal(selectAiTierModel('premium',{...injected,plan:'essentiel'}),null);
  assert.equal(selectAiTierModel('premium',{...injected,plan:'equipe'}),premium.modelId);
  assert.equal(selectAiTierModel('premium',{...injected,plan:'equipe',policy:[]}),null);
  assert.equal(selectAiTierModel('premium',{...injected,plan:'equipe',optIn:[receipt(starter)]}),null);
});

test('selection never expands roles, tenant scope, consent, or non-chat ability', () => {
  for (const role of ['reader','contributor','manager','admin']) {
    assert.equal(select('starter',{actor:{...ctx.actor,role}}),gemmaModel.id);
    assert.equal(canManageAiTierPolicy({role}),role==='admin');
    assert.equal(select('starter',{actor:{...ctx.actor,role},purpose:'ontology-write'}),null);
  }
  for (const patch of [
    {actor:{role:'admin',tenantId:'other'}}, {actor:{...ctx.actor,role:'owner'}},
    {dossier:{...ctx.dossier,accessVerified:false}},{dossier:{...ctx.dossier,aiAuthorized:false}},
    {optIn:[{...receipt(starter),tenantId:'other'}]}, {optIn:[{...receipt(starter),policyRevision:'obsolete'}]},
    {aiEnabled:false},
  ]) assert.equal(select('starter',patch),null);
  const dossier={...ctx.dossier,dataScope:'real'};
  assert.equal(select('starter',{dossier}),gemmaModel.id);
  assert.equal(select('starter',{dossier,optIn:[{...receipt(starter),realDataApproved:false}]}),null);
  assert.equal(select('starter',{dossier,supportedModels:[{...provider(starter),realDataApproved:false}]}),null);
});

test('provider cost comparisons are conservative integer microdollars, not billed user tokens', () => {
  const rates=AI_TIER_CANDIDATES.map(tier=>estimateTextInference(tier.modelId,5000,1000));
  assert.deepEqual(rates,[800,1300,2500]);
  assert.equal(estimateTextInference(gemmaModel.id,1,1),1);
  assert.equal(estimateTextInference(gemmaModel.id,1,0),1);
  for (const input of [NaN,Infinity,-1,0,1.5,undefined,'5000']) assert.equal(estimateTextInference(gemmaModel.id,input,1000),null);
  assert.equal(estimateTextInference('unknown',5000,1000),null);
});

test('worst-case text reservation requires trusted verified bounds in every window', () => {
  const bound={verified:true,maxInputTokens:5000,maxOutputTokens:1000};
  const balances={tenantDaily:800,tenantMonthly:800,accountDaily:800,accountMonthly:800,modelMonthly:800};
  const reserve=reserveTextInference(gemmaModel.id,bound,balances);
  assert.equal(reserve.reserveMicros,800);
  assert.equal(reserve.windows.length,5);
  for (const window of reserve.windows) {
    const short={...balances,[window]:799};
    assert.equal(reserveTextInference(gemmaModel.id,bound,short),null);
    delete short[window];
    assert.equal(reserveTextInference(gemmaModel.id,bound,short),null);
  }
  assert.equal(reserveTextInference(gemmaModel.id,{...bound,verified:false},balances),null);
  assert.equal(reserveTextInference(gemmaModel.id,{...bound,maxOutputTokens:0},balances),null);
});

test('unknown or voice usage never refunds reservation; measured provider overrun is retained', () => {
  const bound={verified:true,maxInputTokens:5000,maxOutputTokens:1000};
  const balances={tenantDaily:800,tenantMonthly:800,accountDaily:800,accountMonthly:800,modelMonthly:800};
  const reservation=reserveTextInference(gemmaModel.id,bound,balances);
  const measured={modelId:gemmaModel.id,kind:'billable-text',verified:true,inputTokens:4000,outputTokens:700};
  assert.deepEqual(reconcileTextInference(reservation,measured),{state:'metered',settledMicros:610,heldMicros:610,releaseMicros:190});
  for (const report of [null,{}, {...measured,verified:false},{...measured,kind:'voice-seconds'},
    {...measured,modelId:premium.modelId},{...measured,inputTokens:0},{...measured,outputTokens:undefined}]) {
    assert.deepEqual(reconcileTextInference(reservation,report),{state:'unknown',settledMicros:null,heldMicros:800,releaseMicros:0});
  }
  assert.deepEqual(reconcileTextInference(reservation,{...measured,inputTokens:6000,outputTokens:1000}),
    {state:'overrun',settledMicros:900,heldMicros:900,releaseMicros:0});
  assert.equal(reconcileTextInference({...reservation,reserveMicros:1},measured),null);
});
