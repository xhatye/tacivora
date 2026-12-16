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
export function dossierWork(data:State,client:Client){
 const cards=data.cards.filter(c=>c.client===client.id&&c.status!=='archived');
 return {validated:cards.filter(c=>c.status==='published'&&!c.invalidated).length,pending:data.user.role==='reader'?0:cards.filter(c=>c.status!=='published'||c.invalidated).length,open:data.tasks.filter(t=>t.client===client.id&&!t.done).length+data.points.filter(p=>p.client===client.id&&p.status==='open').length};
}
export function filterDossiers(data:State,filter:DossierFilter){
 return data.clients.filter(c=>{
  const work=dossierWork(data,c);
  return (filter.status==='all'||c.status===filter.status)&&(filter.owner==='all'||c.owner===filter.owner)&&(filter.work==='all'||filter.work==='pending'&&work.pending>0||filter.work==='open'&&work.open>0)&&normalizeSearch(c.name+' '+c.sector+' '+c.reference+' '+c.owner).includes(normalizeSearch(filter.query));
 });
}
export function visibleKnowledge(data:State,review=false):Card[]{
 const clients=new Set(data.clients.map(c=>c.id));
 return data.cards.filter(c=>c.status!=='archived'&&(!c.client||clients.has(c.client))&&(data.user.role!=='reader'||c.status==='published'&&!c.invalidated)&&(!review||['draft','review'].includes(c.status)||!!c.invalidated));
}
