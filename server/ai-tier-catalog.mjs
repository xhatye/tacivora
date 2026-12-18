import {gemmaModel} from '../shared/workers-ai-models.mjs';
import {businessOffers} from '../shared/business-offers.mjs';

// Research snapshots for comparing model costs, not product prices or runtime provisioning.
export const AI_TIER_CANDIDATES = Object.freeze([
  Object.freeze({id:'starter', title:'Starter', modelId:gemmaModel.id, label:gemmaModel.label,
    inputMicrosPerMillion:100000, outputMicrosPerMillion:300000,
    reference:'https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/'}),
  Object.freeze({id:'standard', title:'Standard', modelId:'@cf/openai/gpt-oss-20b', label:'GPT-OSS 20B',
    inputMicrosPerMillion:200000, outputMicrosPerMillion:300000,
    reference:'https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/'}),
  Object.freeze({id:'premium', title:'Premium', modelId:'@cf/openai/gpt-oss-120b', label:'GPT-OSS 120B',
    inputMicrosPerMillion:350000, outputMicrosPerMillion:750000,
    reference:'https://developers.cloudflare.com/workers-ai/models/gpt-oss-120b/'}),
]);

const roles = new Set(['admin','manager','contributor','reader']);
const knownPlan = plan => typeof plan === 'string' && (plan === 'discovery' || Object.hasOwn(businessOffers, plan));
const found = (id, rows) => Array.isArray(rows) && rows.filter(row => row?.modelId === id).length === 1;
export const canManageAiTierPolicy = actor => actor?.role === 'admin';
export const AI_TIER_PRICE_DATE = '2026-12-17';

function tierAccess(tier, context) {
  // Context is constructed by authenticated server code from current rows/receipts, never from a request body.
  const {actor, dossier, aiEnabled, plan, supportedModels, optIn, policy, usage} = context ?? {};
  if (!roles.has(actor?.role) || typeof actor.tenantId !== 'string' || !actor.tenantId
    || actor.tenantId !== dossier?.tenantId || dossier?.accessVerified !== true
    || !['fictional','real'].includes(dossier?.dataScope)
    || aiEnabled !== true || dossier.aiAuthorized !== true || !knownPlan(plan)
    || context.purpose !== 'chat') return false;

  if (!found(tier.modelId, supportedModels) || !found(tier.modelId, optIn)) return false;
  const adapter = supportedModels.find(row => row?.modelId === tier.modelId);
  const receipt = optIn.find(row => row?.modelId === tier.modelId);
  if (adapter.ready !== true || adapter.processor !== 'workers-ai'
    || typeof adapter.policyRevision !== 'string' || !adapter.policyRevision.trim()
    || receipt.active !== true || receipt.tenantId !== actor.tenantId || receipt.policyRevision !== adapter.policyRevision
    || (dossier.dataScope === 'real' && (adapter.realDataApproved !== true || receipt.realDataApproved !== true))) return false;

  // New tier wiring requires cost tracking and confirmed reserve/settle enforcement. Legacy base behavior is unaffected.
  if (!found(tier.modelId, usage) || usage.find(row => row?.modelId === tier.modelId).enforced !== true) return false;
  if (tier.id === 'starter') return true;

  // A documented model, even on the shared provider, never implies a paid entitlement or a configured adapter.
  if (plan === 'discovery' || !found(tier.modelId, policy)) return false;
  const entitlement = policy.find(row => row?.modelId === tier.modelId);
  return entitlement.enabled === true && entitlement.tier === tier.id
    && entitlement.policyRevision === adapter.policyRevision
    && Array.isArray(entitlement.eligiblePlans) && entitlement.eligiblePlans.includes(plan);
}

export function aiTierChoices(context) {
  return AI_TIER_CANDIDATES.map(tier => {
    const available = tierAccess(tier, context);
    return {id:tier.id, title:tier.title, available, ...(available ? {label:tier.label} : {})};
  });
}

export function selectAiTierModel(requestedTier, context) {
  const id = requestedTier === undefined ? 'starter' : requestedTier;
  const tier = AI_TIER_CANDIDATES.find(candidate => candidate.id === id);
  // No silent downgrade for an explicit unsupported selection; no arbitrary model ID passes.
  return tier && tierAccess(tier, context) ? tier.modelId : null;
}

const safeInt = value => Number.isSafeInteger(value) && value >= 0;
const usdScale = 1_000_000n;
function textualCost(modelId, input, output) {
  const tier = AI_TIER_CANDIDATES.find(candidate => candidate.modelId === modelId);
  if (!tier || !safeInt(input) || input < 1 || !safeInt(output)) return null;
  const exact = BigInt(input) * BigInt(tier.inputMicrosPerMillion) + BigInt(output) * BigInt(tier.outputMicrosPerMillion);
  const cost = Number((exact + usdScale - 1n) / usdScale);
  return safeInt(cost) ? cost : null;
}

export function estimateTextInference(modelId, inputTokens, outputTokens) {
  // Rounded-up nominal provider comparison only, not a customer's actual bill, allowance, or subscription price.
  return textualCost(modelId,inputTokens,outputTokens);
}

export function reserveTextInference(modelId, verifiedBound, balances) {
  // Use only server-verified hard input/output limits, not characters, browser estimates, or request-provided caps.
  if (verifiedBound?.verified !== true || !safeInt(verifiedBound.maxOutputTokens) || verifiedBound.maxOutputTokens < 1) return null;
  const reserveMicros = textualCost(modelId,verifiedBound.maxInputTokens,verifiedBound.maxOutputTokens);
  const windows = ['tenantDaily','tenantMonthly','accountDaily','accountMonthly','modelMonthly'];
  if (reserveMicros === null || !windows.every(key => {
    const amount = balances && Object.hasOwn(balances,key) ? balances[key] : undefined;
    return safeInt(amount) && amount >= reserveMicros;
  })) return null;
  // No storage or concurrency control here. Apply these reservations together, atomically in the existing budget transaction.
  return {modelId,reserveMicros,windows,maxInputTokens:verifiedBound.maxInputTokens,maxOutputTokens:verifiedBound.maxOutputTokens};
}

export function reconcileTextInference(reservation, measurement) {
  const reserved = reservation?.reserveMicros;
  if (!safeInt(reserved) || reserved < 1 || !safeInt(reservation.maxInputTokens) || !safeInt(reservation.maxOutputTokens)
    || textualCost(reservation.modelId,reservation.maxInputTokens,reservation.maxOutputTokens) !== reserved) return null;
  // Provider-approved billed token semantics only (including reasoning in output if billed that way).
  // Voice and missing/provider-ambiguous counts are not zero and must use separate units or manual reconciliation.
  const measured = measurement?.verified === true && measurement.modelId === reservation.modelId
    && measurement.kind === 'billable-text' ? textualCost(measurement.modelId,measurement.inputTokens,measurement.outputTokens) : null;
  if (measured === null) return {state:'unknown',settledMicros:null,heldMicros:reserved,releaseMicros:0};
  if (measurement.inputTokens > reservation.maxInputTokens || measurement.outputTokens > reservation.maxOutputTokens) {
    return {state:'overrun',settledMicros:measured,heldMicros:Math.max(reserved,measured),releaseMicros:0};
  }
  return {state:'metered',settledMicros:measured,heldMicros:measured,releaseMicros:reserved-measured};
}
