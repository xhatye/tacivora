import type {Column,DocumentRef,Proof,Result} from './matrix-model.ts';
import {normalize} from './matrix-model.ts';
import {compactMatrixValue} from '../shared/matrix-values.mjs';
// Local structured extraction: preserve exact source spans, identify relevant lines
// rather than concatenating arbitrary document matches, and avoid guessing missing values.
const stop=new Set('quel quelle quels quelles est sont des les une dans pour avec par qui ces cette faut faire reste restent doit doivent dossier dossiers document documents'.split(' '));
const hints:Record<string,string[]>={person:['contact','responsable','interlocuteur','interlocutrice','referent','suit la collecte','prend le relais'],date:['date','echeance','avant le','au plus tard','cloture','declaration'],list:['manquant','attente','attendu','a recevoir','non recu','reste a','exception','point ouvert'],action:['verifier','relancer','controler','rapprocher','confirmer','demander','reprendre','envoyer']};
function exactPassages(doc:DocumentRef){
 return doc.text.split(/\n+/).flatMap(line=>line.includes(' | ')?[line]:line.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/)).map(text=>text.trim()).filter(text=>text.length>=12&&!/^\[Pages? [\d, ]+\]$/.test(text)).map(text=>text.slice(0,800));
}
export function extractMatrixCell(column:Column,docs:DocumentRef[]):Result{
 const type=column.type??'text',terms=[...new Set(normalize(column.question).match(/[a-z0-9]{3,}/g)??[])].filter(t=>!stop.has(t));
 const keywords=hints[type]??[];
 const strictMissing=type==='list'&&/manqu|attend|pieces.*recevoir/.test(normalize(column.question));
 const candidates=docs.flatMap(doc=>exactPassages(doc).map((quote,index)=>{
  const body=normalize(quote),termHits=terms.filter(t=>body.includes(t)).length,hintHits=keywords.filter(t=>body.includes(t)).length;
  if(strictMissing&&!/(manqu|attend|a recevoir|non recu|non transmis|en attente)/.test(body))return null;
  if(!termHits&&!hintHits)return null;
  if(type==='date'&&!/\b\d{1,4}[-/.]\d{1,2}|\b\d{1,2}\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b/.test(body))return null;
  if(type==='date'&&!termHits&&hintHits<2)return null;
  return {doc,quote,index,score:termHits*5+hintHits*3};
 }).filter((v):v is NonNullable<typeof v>=>v!==null)).sort((a,b)=>b.score-a.score||a.index-b.index);
 const seen=new Set<string>(),hits=candidates.filter(c=>{const key=c.doc.kind+':'+c.doc.id+':'+c.quote;if(seen.has(key))return false;seen.add(key);return true}).slice(0,8);
 let selected=hits.slice(0,5);
 if(type==='person'){const withName=hits.filter(h=>compactMatrixValue(h.quote,'person').answer!=='Contact à préciser');selected=withName.length?withName.slice(0,5):[]}
 const proofs:Proof[]=selected.map(({doc,quote})=>({id:doc.id,kind:doc.kind,version:doc.version,name:doc.name,quote}));
 if(!selected.length)return {answer:type==='person'?'Contact à préciser':type==='date'?'Date non précisée':'Non trouvé',items:[],evidence:[],engine:'documentary'};
 if(type==='person'){
  const names=[...new Set(selected.map(h=>compactMatrixValue(h.quote,'person').answer))];
  return {answer:names.join(' / '),items:names,conflict:names.length>1,evidence:proofs,engine:'documentary'};
 }
 const compact=compactMatrixValue(selected.map(h=>h.quote).join('\n'),type);
 return {...compact,evidence:proofs,engine:'documentary'};
}
