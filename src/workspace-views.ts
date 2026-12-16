import type {Card,Client,State} from './types';
import {normalizeSearch} from './workspace-search';

export const DOSSIER_COLUMNS=['reference','owner','status','validated','pending','updated'] as const;
export type DossierFilter={query:string;status:string;owner:string;work:'all'|'pending'|'open';layout:'list'|'grid';sort:'name'|typeof DOSSIER_COLUMNS[number];descending:boolean;columns:string[]};
export type PersonalView={id:string;name:string;filter:DossierFilter};
export const defaultDossierFilter=():DossierFilter=>({query:'',status:'all',owner:'all',work:'all',layout:'list',sort:'updated',descending:true,columns:['reference','owner','status','validated','updated']});
export const workspaceScope=(data:State)=>JSON.stringify([data.tenant.id||data.tenant.name,data.user.id,data.user.role]);
export function parsePersonalViews(raw:string|null):PersonalView[]{
 try{
  const rows:unknown=JSON.parse(raw||'[]');if(!Array.isArray(rows))return [];
  const seen=new Set<string>();return rows.slice(0,12).flatMap(row=>{
   if(!row||typeof row!=='object'||typeof row.id!=='string'||!row.id||row.id.length>100||seen.has(row.id)||typeof row.name!=='string'||!row.name.trim()||!row.filter||typeof row.filter!=='object')return [];
   const f=row.filter,base=defaultDossierFilter();seen.add(row.id);
   return [{id:row.id,name:row.name.trim().slice(0,48),filter:{query:typeof f.query==='string'?f.query.slice(0,120):'',status:typeof f.status==='string'?f.status.slice(0,80):'all',owner:typeof f.owner==='string'?f.owner.slice(0,120):'all',work:f.work==='pending'||f.work==='open'?f.work:'all',layout:f.layout==='grid'?'grid':'list',sort:['name',...DOSSIER_COLUMNS].includes(f.sort)?f.sort:'updated',descending:typeof f.descending==='boolean'?f.descending:true,columns:Array.isArray(f.columns)?DOSSIER_COLUMNS.filter(c=>f.columns.includes(c)):base.columns}}];
  });
 }catch{return []}
}
// Build once per data snapshot; filters, table columns and the grid share the counts.
export function indexDossierWork(data:State){
 const rows=new Map(data.clients.map(client=>[client.id,{validated:0,pending:0,open:0}]));
 const forClient=(id:string|null)=>id===null?undefined:rows.get(id);
 for(const card of data.cards){
  const row=forClient(card.client);
  if(!row||card.status==='archived')continue;
  if(card.status==='published'&&!card.invalidated)row.validated++;
  else if(data.user.role!=='reader')row.pending++;
 }
 for(const task of data.tasks){
  const row=forClient(task.client);
  if(row&&!task.done)row.open++;
 }
 for(const point of data.points){
  const row=forClient(point.client);
  if(row&&point.status==='open')row.open++;
 }
 return (client:Client)=>rows.get(client.id)??{validated:0,pending:0,open:0};
}
export function filterDossiers(data:State,filter:DossierFilter,workFor=indexDossierWork(data)){
 const query=normalizeSearch(filter.query);
 return data.clients.filter(c=>{
  const work=workFor(c);
  return (filter.status==='all'||c.status===filter.status)&&(filter.owner==='all'||c.owner===filter.owner)&&(filter.work==='all'||filter.work==='pending'&&work.pending>0||filter.work==='open'&&work.open>0)&&(!query||normalizeSearch(c.name+' '+c.sector+' '+c.reference+' '+c.owner).includes(query));
 });
}
export function visibleKnowledge(data:State,review=false):Card[]{
 const clients=new Set(data.clients.map(c=>c.id));
 return data.cards.filter(c=>c.status!=='archived'&&(!c.client||clients.has(c.client))&&(data.user.role!=='reader'||c.status==='published'&&!c.invalidated)&&(!review||['draft','review'].includes(c.status)||!!c.invalidated));
}
