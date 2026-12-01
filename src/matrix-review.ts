import type {State} from './types';
type Row={id:string;clientId:string;kind:'client'|'source'|'card'};
type Proof={id:string;kind:'source'|'card';version:number;name:string;quote:string};
type Result={answer:string;evidence:Proof[];error?:string;reviewed?:boolean;stale?:boolean};
export type MatrixCellStatus='empty'|'error'|'stale'|'unproven'|'pending'|'verified';
// Same access scope as the existing matrix. Never display unavailable or stale excerpts.
export function visibleMatrixProofs<T extends Proof>(row:Row,result:{evidence:T[]}|undefined,data:State):T[]{
 if(!result||!data.clients.some(c=>c.id===row.clientId))return [];
 const published=data.cards.filter(c=>c.client===row.clientId&&c.status==='published'&&!c.invalidated);
 return result.evidence.filter(ref=>{
  if(row.kind!=='client'&&(row.id!==ref.id||row.kind!==ref.kind))return false;
  if(ref.kind==='card'){const card=published.find(c=>c.id===ref.id);return !!card&&card.version===ref.version&&ref.quote.length>=12&&card.content.includes(ref.quote);}
  const source=data.sources.find(s=>s.id===ref.id&&s.client===row.clientId&&!s.deleted);
  return !!source&&source.version===ref.version&&ref.quote.length>=12&&(!source.text||source.text.includes(ref.quote))&&(data.user.role!=='reader'||published.some(c=>c.sourceIds.includes(source.id)));
 });
}
export function matrixCellStatus(row:Row,result:Result|undefined,data:State):MatrixCellStatus{
 if(!result)return 'empty';
 if(result.stale||!data.clients.some(c=>c.id===row.clientId))return 'stale';
 if(result.error)return 'error';
 if(!result.evidence.length)return 'unproven';
 if(visibleMatrixProofs(row,result,data).length!==result.evidence.length)return 'stale';
 return result.reviewed?'verified':'pending';
}
