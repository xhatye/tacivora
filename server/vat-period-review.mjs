import {createHash} from 'node:crypto';
import {fail} from './cloud-store.mjs';
import {vatHandoffContext} from './vat-handoff-context.mjs';

const kind='vat-review-receipts';
const contract='vat-period-review-v1';
const roles=new Set(['admin','manager','contributor','reader']);
const validId=value=>typeof value==='string'&&/^[a-zA-Z0-9._:-]{1,120}$/.test(value);
const versioned=value=>Number.isSafeInteger(value)&&value>=1;
const isToken=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const key=ref=>ref.kind+':'+ref.id;
const entry=(kind,evidence=null)=>({kind,evidence});

function scope(user,context){
 if(context.status!=='open'||!context.period||!validId(user.id)||!validId(user.tenant)||!roles.has(user.role)||user.active===false)return null;
 const {clientId,campaignId,planId,period}=context;
 const parts=[contract,user.tenant,user.id,clientId,campaignId,planId,period];
 return {id:'vat-period-review:'+hash(parts),parts,actorId:user.id,campaignId,planId,period};
}

function timestamp(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))return false;
 return Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
}

function asBaseline(row,expected,user,clientId){
 if(!row||row.id!==expected.id||row.authorId!==expected.actorId||row.tenant!==user.tenant||row.client!==clientId||
  row.contract!==contract||row.campaignId!==expected.campaignId||row.planId!==expected.planId||row.period!==expected.period||
  !timestamp(row.confirmedAt)||!versioned(row.version)||!versioned(row.planVersion)||!isToken(row.signature)||
  !Array.isArray(row.evidence)||!row.evidence.length||row.evidence.length>8)return null;
 const refs=new Map();
 for(const ref of row.evidence){
  if(!ref||!['source','card'].includes(ref.kind)||!validId(ref.id)||!versioned(ref.version)||refs.has(key(ref)))return null;
  refs.set(key(ref),ref.version);
 }
 return {refs};
}

async function reviewRecord(store,user,context){
 const expected=scope(user,context);
 if(!expected)return null;
 const {evidence,...facts}=context;
 const visible=evidence.slice().sort((a,b)=>key(a).localeCompare(key(b),'en'));
 // Bound to the exact visible review, current account and current scope. Do not retain
 // factual strings in the baseline, send anything to a model, or rely on this token for ACL.
 const reviewToken=visible.length?hash([expected.parts,facts,visible]):null;
 const row=await store.get(expected.id,kind,user.tenant);
 const baseline=asBaseline(row,expected,user,context.clientId);
 const comparison={state:row?'unknown':'no-baseline',confirmedAt:null,reviewToken:row&&!baseline?null:reviewToken,
  planVersionChanged:false,changes:[]};
 if(!baseline)return {comparison,expected,row,visible};
 comparison.confirmedAt=row.confirmedAt;
 comparison.planVersionChanged=row.planVersion!==context.planVersion;
 const current=new Set();
 for(const proof of visible){
  const refKey=key(proof),previous=baseline.refs.get(refKey);
  current.add(refKey);
  if(previous===undefined)comparison.changes.push(entry('proof-added',proof));
  else if(previous<proof.version)comparison.changes.push(entry('proof-version-changed',proof));
 }
 // Losing a link may reflect a changed version, a scope/access change, or a proof no longer
 // associated with this plan. Never name or open the previously visible item from the receipt.
 if([...baseline.refs.keys()].some(refKey=>!current.has(refKey)))comparison.changes.push(entry('proof-unavailable'));
 if(comparison.changes.some(change=>change.evidence))comparison.state='changed';
 else if(!comparison.planVersionChanged&&reviewToken===row.signature)comparison.state='unchanged';
 return {comparison,expected,row,visible};
}

export async function readVatPeriodReview(store,user,selection,authorize){
 const context=await vatHandoffContext(store,user,selection,authorize);
 const review=await reviewRecord(store,user,context);
 return review?{...context,comparison:review.comparison}:context;
}

export async function confirmVatPeriodReview(store,user,selection,body,authorize){
 if(body?.confirmed!==true||!isToken(body.reviewToken)||Object.keys(body).some(k=>!['campaignId','planId','confirmed','reviewToken'].includes(k)))
  fail('Confirmez votre revue de cette période TVA.',400);
 // Always freshly resolve the same open plan, dossier ACL, policy and current proof
 // before accessing the personal receipt. The route runs in the existing tenant transaction.
 const context=await vatHandoffContext(store,user,selection,authorize);
 const review=await reviewRecord(store,user,context);
 if(!review?.comparison.reviewToken||review.comparison.reviewToken!==body.reviewToken)
  fail('La reprise a changé ou n’a plus de preuve consultable. Actualisez avant de confirmer.',409);
 const {expected,row,visible,comparison}=review;
 if(comparison.state==='unchanged')return {...context,comparison};
 const confirmedAt=new Date().toISOString();
 const value={contract,authorId:expected.actorId,campaignId:expected.campaignId,planId:expected.planId,
  period:expected.period,planVersion:context.planVersion,confirmedAt,signature:comparison.reviewToken,
  evidence:visible.map(({kind,id,version})=>({kind,id,version}))};
 if(row)await store.update(row,row.version,value);
 else await store.put(kind,user.tenant,context.clientId,value,expected.id);
 return {...context,comparison:{state:'unchanged',confirmedAt,reviewToken:comparison.reviewToken,planVersionChanged:false,changes:[]}};
}
