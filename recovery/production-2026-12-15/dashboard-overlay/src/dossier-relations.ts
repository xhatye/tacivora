import type {State} from './types';
import {visibleTaskEvidence} from '../shared/task-evidence.mjs';

export type RelationKind='client'|'source'|'card'|'task'|'point';
export type RelationObject={id:string;recordId:string;kind:RelationKind;title:string;detail:string};
export type RelationLink={id:string;source:string;target:string;label:string};
export function dossierRelations(data:State,clientId:string){
 const client=data.clients.find(c=>c.id===clientId),nodes:RelationObject[]=[],edges:RelationLink[]=[];
 if(!client)return {nodes,edges};
 const tenant=client.tenant;
 const inScope=(r:{tenant:string;client:string|null})=>r.tenant===tenant&&r.client===client.id;
 const sources=data.sources.filter(s=>inScope(s)&&!s.deleted);
 const cards=data.cards.filter(c=>inScope(c)&&c.status!=='archived'&&(data.user.role!=='reader'||c.status==='published'&&!c.invalidated));
 const tasks=visibleTaskEvidence(data.tasks.filter(inScope),cards,sources),points=data.points.filter(inScope);
 const add=(kind:RelationKind,r:{id:string},title:string,detail:string)=>nodes.push({id:kind+':'+r.id,recordId:r.id,kind,title,detail});
 const link=(source:string,target:string,label:string)=>{if(!edges.some(e=>e.source===source&&e.target===target))edges.push({id:source+'|'+target,source,target,label})};
 add('client',client,client.name,client.owner||'Responsable à attribuer');
 sources.forEach(s=>add('source',s,s.name,'Document · version '+s.version));
 cards.forEach(c=>add('card',c,c.title,c.invalidated?'Source modifiée · à relire':c.status==='published'?'Consigne validée':c.status==='review'?'Consigne à valider':'Brouillon'));
 tasks.forEach(t=>add('task',t,t.title,t.done?'Action terminée':'Action à reprendre'));
 points.forEach(p=>add('point',p,p.title,p.status==='open'?'Point ouvert':'Point résolu'));
 cards.forEach(c=>c.sourceIds.forEach(id=>{if(sources.some(s=>s.id===id))link('source:'+id,'card:'+c.id,'Document cité')}));
 tasks.forEach(t=>{const ref=t.evidence;if(!ref)return;const record=(ref.kind==='card'?cards:sources).find(r=>r.id===ref.id&&r.version===ref.version);if(record)link(ref.kind+':'+ref.id,'task:'+t.id,'Référence de l’action')});
 // Attach objects without a documentary parent to their actual dossier, not an inferred dependency.
 nodes.slice(1).forEach(n=>{if(!edges.some(e=>e.target===n.id))link('client:'+client.id,n.id,'Dans ce dossier')});
 return {nodes,edges};
}
export function downstreamObjects(id:string,edges:RelationLink[]){
 const seen=new Set<string>([id]),queue=[id];
 for(let i=0;i<queue.length;i++)for(const e of edges)if(e.source===queue[i]&&!seen.has(e.target)){seen.add(e.target);queue.push(e.target)}
 seen.delete(id);return seen;
}
