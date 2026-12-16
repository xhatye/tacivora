import {CABINET_SCOPE} from './home-search';
import type {Answer,Citation,State,View} from './types';
import type {TaxReference} from './bofip-references';
import type {WebReference} from './public-web-search';
import {resolveChatHelp,type ChatHelp} from './chat-product-help';
import type {PublicAiAnswer} from './public-ai-client';
import type {ChatContextAnswer,ChatContextRef} from './chat-workspace';
import type {AgentDraft} from './agent-workflow';
import type {OntologyAnswer} from './OntologyPlan';

type SavedAnswer = Pick<Answer,'id'> & {kind:'saved'};
export type SearchTurn = {
  kind:'search';
  id:string;
  text:string;
  created:string;
  cards:Pick<Citation,'cardId'|'version'>[];
  documentMatches:boolean;
  taxReferences?:TaxReference[];
  webReferences?:WebReference[];
  webUnavailable?:boolean;
  answerId?:string;
  documentary?:boolean;
};
type HelpTurn={kind:'help';id:string;text:string;created:string}&ChatHelp;
type AssistantTurn={kind:'assistant';id:string;text:string;created:string;response:PublicAiAnswer;helpContext?:ChatHelp};
type ContextTurn={kind:'context';id:string;text:string;created:string;answer:string;engine:'ai'|'workspace';
  context:ChatContextRef[];references:ChatContextAnswer['references'];destination?:{view:View;label:string;clientId?:string};
  point?:{clientId:string;title:string};revision?:'proposed'|'saved';agent?:AgentDraft;ontology?:OntologyAnswer};
type VisibleSearchTurn=SearchTurn&{grounded?:Answer};
export type VisibleChatTurn=Answer|VisibleSearchTurn|HelpTurn|AssistantTurn|ContextTurn;
type Turn = SavedAnswer | SearchTurn | HelpTurn | AssistantTurn | ContextTurn;
export type ChatThread = {id:string;scope:string;turns:Turn[];title?:string;pinned?:boolean;archived?:boolean;
  folder?:string;deleted?:boolean;hiddenAnswers?:string[]};
export type ChatSettings=Pick<ChatThread,'title'|'pinned'|'archived'|'folder'>;

export function helpInConversation(turns:VisibleChatTurn[]){
  let previous:ChatHelp|undefined;
  return turns.map(turn=>{
    if('kind' in turn){
      previous=turn.kind==='assistant'?turn.helpContext:turn.kind==='help'?turn:
        turn.kind==='search'&&!turn.documentary&&!turn.answerId&&!turn.cards.length&&!turn.documentMatches&&turn.taxReferences===undefined&&turn.webReferences===undefined
          ?resolveChatHelp(turn.text,previous):undefined;
    }else{
      previous=turn.engine!=='ai'&&turn.status==='insufficient'?resolveChatHelp(turn.question,previous):undefined;
    }
    return previous;
  });
}

export function chatHistoryKey(data:State){
  return 'tacivora:chat-history:v1:'+JSON.stringify([data.tenant.id??data.tenant.name,data.user.id]);
}

export function readChatThreads(key:string):ChatThread[]{
  try {
    const threads=JSON.parse(localStorage.getItem(key)??'[]');
    return Array.isArray(threads)?threads:[];
  } catch {
    return [];
  }
}

export function appendChatTurn(key:string,previous:ChatThread[],id:string,scope:string,turn:Turn){
  const stored=readChatThreads(key);
  const threads=new Map([...previous,...stored].map(thread=>[thread.id,thread]));
  const thread=threads.get(id);
  if(!thread?.deleted&&!thread?.turns.some(item=>item.id===turn.id)){
    threads.set(id,{...thread,id,scope,turns:[...(thread?.turns??[]),turn]});
  }
  const next=[...threads.values()];
  try {localStorage.setItem(key,JSON.stringify(next));} catch {}
  return next;
}

export function changeChatThread(key:string,previous:ChatThread[],thread:{id:string;scope:string;turns:VisibleChatTurn[]},settings:ChatSettings|'delete'){
  const threads=new Map([...previous,...readChatThreads(key)].map(item=>[item.id,item]));
  const current=threads.get(thread.id)??{id:thread.id,scope:thread.scope,turns:[]};
  if(!current.deleted){
    if(settings==='delete'){
      const hiddenAnswers=[...new Set([...current.turns,...thread.turns].flatMap(turn=>
        !('kind' in turn)||turn.kind==='saved'?[turn.id]:turn.kind==='search'&&turn.answerId?[turn.answerId]:[]
      ))];
      threads.set(thread.id,{id:thread.id,scope:thread.scope,turns:[],deleted:true,hiddenAnswers});
    }else threads.set(thread.id,{...current,...settings});
  }
  const next=[...threads.values()];
  localStorage.setItem(key,JSON.stringify(next));
  return next;
}

export function markChatActionSaved(key:string,previous:ChatThread[],turnId:string,action:'revision'|'point'){
  const threads=new Map([...previous,...readChatThreads(key)].map(thread=>[thread.id,thread]));
  const next=[...threads.values()].map(thread=>thread.turns.some(turn=>turn.id===turnId)?{
    ...thread,turns:thread.turns.map(turn=>turn.id===turnId&&turn.kind==='context'?(action==='revision'
      ?{...turn,revision:'saved' as const}
      :{...turn,point:undefined,answer:'Le point a été ajouté au suivi du dossier.'}):turn),
  }:thread);
  try{localStorage.setItem(key,JSON.stringify(next))}catch{}
  return next;
}

export function updateAgentTurn(key:string,previous:ChatThread[],turnId:string,agent:AgentDraft){
  const threads=new Map([...previous,...readChatThreads(key)].map(thread=>[thread.id,thread]));
  const next=[...threads.values()].map(thread=>({...thread,turns:thread.turns.map(turn=>
    turn.id===turnId&&turn.kind==='context'?{...turn,agent}:turn)}));
  try{localStorage.setItem(key,JSON.stringify(next))}catch{}
  return next;
}

export function visibleChatThreads(threads:ChatThread[],data:State){
  const clients=new Set(data.clients.map(client=>client.id));
  const answers=new Map(data.questions.filter(answer=>answer.authorId===data.user.id&&answer.client&&clients.has(answer.client))
    .map(answer=>[answer.id,answer]));
  const listed=new Set(threads.flatMap(thread=>[...(thread.hiddenAnswers??[]),...thread.turns.flatMap(turn=>
    turn.kind==='search'&&turn.answerId?[turn.id,turn.answerId]:[turn.id]
  )]));
  const previous=new Map<string,ChatThread>();
  for(const answer of [...answers.values()].sort((a,b)=>a.created.localeCompare(b.created))){
    if(listed.has(answer.id)||!answer.client)continue;
    const scope=answer.client;
    const id='previous:'+scope;
    const thread=previous.get(scope)??{id,scope,turns:[]};
    thread.turns.push({kind:'saved',id:answer.id});
    previous.set(scope,thread);
  }
  for(const thread of threads){
    const earlier=previous.get(thread.id);
    previous.set(thread.id,earlier?{...thread,turns:[...earlier.turns,...thread.turns]}:thread);
  }
  return [...previous.values()].flatMap(thread=>{
    if(thread.deleted||thread.scope!==CABINET_SCOPE&&!clients.has(thread.scope))return [];
    const turns=thread.turns.flatMap((turn):VisibleChatTurn[]=>{
      if(turn.kind==='search'){
        const answer=turn.answerId?answers.get(turn.answerId):undefined;
        return [{...turn,grounded:answer&&(answer.client===thread.scope||thread.scope===CABINET_SCOPE)?answer:undefined}];
      }
      if(turn.kind!=='saved')return [turn];
      const answer=answers.get(turn.id);
      return answer&&(answer.client===thread.scope||thread.scope===CABINET_SCOPE)?[answer]:[];
    });
    if(!turns.length)return [];
    const first=turns[0];
    return [{
      id:thread.id,scope:thread.scope,turns,updated:turns.at(-1)!.created,
      title:thread.title||('kind' in first?first.text:first.question),
      pinned:Boolean(thread.pinned),archived:Boolean(thread.archived),
      folder:thread.folder&&clients.has(thread.folder)?thread.folder:undefined,
    }];
  }).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updated.localeCompare(a.updated));
}
export type HistoryChat=ReturnType<typeof visibleChatThreads>[number];
