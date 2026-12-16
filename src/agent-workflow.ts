import {normalizeGuideText} from './public-guide';
import type {ChatContextRef} from './chat-workspace';
import type {HomeQuestion} from './home-search';
import type {State} from './types';

export type AgentTask={title:string;evidence:ChatContextRef&{quote:string}};
export type AgentDraft={requestId:string;clientId:string;summary:string;tasks:AgentTask[];ownerId:string;
  campaignId?:string;create:boolean;saved?:{campaignId:string;taskIds:string[]}};
export type AgentAnswer={engine:'ai';summary:string;tasks:AgentTask[]};

export function agentIntent(question:string){
  const text=normalizeGuideText(question).replace(/^(?:peux tu|pourrais tu|merci de|est ce que tu peux|tu peux) /u,'');
  if(/^(?:prepare|preparer|cree|creer) (?:un |une |le |la )?(?:resume|synthese|bilan|point|message)\b/u.test(text))return;
  if(!/^(?:prepare|preparer|cree|creer|organise|organiser|ajoute|ajouter|planifie|planifier|complete|completer|lance|lancer)\b/u.test(text))return;
  if(!/\b(?:reprise|passation|taches?|checklist|etapes? de reprise|controle)\b/u.test(text))return;
  return /^(?:ajoute|ajouter|complete|completer)\b/u.test(text)?'add':'create';
}

export function agentDossier(data:State,request:HomeQuestion,previous?:AgentDraft){
  const selected=data.clients.find(client=>client.id===request.clientId);
  const text=' '+normalizeGuideText(request.text)+' ';
  const named=data.clients.filter(client=>text.includes(' '+normalizeGuideText(client.name)+' '));
  const mentioned=[...new Set(request.documents.map(doc=>doc.clientId).filter(Boolean))];
  const candidates=new Set([...named.map(client=>client.id),...mentioned]);
  if(selected)candidates.add(selected.id);
  if(candidates.size>1)return;
  const id=[...candidates][0]??previous?.clientId;
  return data.clients.find(client=>client.id===id);
}

export function agentMembers(data:State,clientId:string){
  return data.members.filter(member=>member.role==='admin'||member.access?.includes(clientId));
}

export function agentOwner(data:State,clientId:string,question:string){
  const text=' '+normalizeGuideText(question)+' ';
  const matches=agentMembers(data,clientId).filter(member=>{
    const name=normalizeGuideText(member.name);
    return text.includes(' '+name+' ')||text.includes(' '+name.split(' ')[0]+' ');
  });
  return matches.length===1?matches[0].id:'';
}
