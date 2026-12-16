import type {State} from './types';
import type {AgentAnswer,AgentTask} from './agent-workflow';
import type {ChatContextRef} from './chat-workspace';
import {normalizeSearch} from './workspace-search';
export function extractionDocuments(data:State,clientId:string){
 return data.sources.filter(s=>s.client===clientId&&!s.deleted&&(!data.demo||data.demoAiContext?.includes('source:'+s.id+':'+s.version)));
}
export function extractedTasks(result:AgentAnswer,context:ChatContextRef[],data:State,clientId:string):AgentTask[]{
 if(result?.engine!=='ai'||!Array.isArray(result.tasks)||!result.tasks.length||result.tasks.length>8)throw Error('L’IA n’a pas proposé d’actions avec des sources vérifiables.');
 const seen=new Set(data.tasks.filter(t=>t.client===clientId).map(t=>normalizeSearch(t.title)));
 return result.tasks.filter(task=>{
  if(typeof task?.title!=='string'||!task.title.trim()||task.title.length>300||!task.evidence||typeof task.evidence.quote!=='string'||task.evidence.quote.length<12||!context.some(c=>c.id===task.evidence.id&&c.version===task.evidence.version&&c.kind===task.evidence.kind))throw Error('Une proposition ne correspond pas aux documents sélectionnés.');
  const key=normalizeSearch(task.title);if(seen.has(key))return false;seen.add(key);return true;
 });
}
export function extractionCurrent(data:State,context:ChatContextRef[],clientId:string){
 return context.every(ref=>data.sources.some(s=>s.id===ref.id&&s.version===ref.version&&s.client===clientId&&!s.deleted));
}
