import type {ChatContextRef} from './chat-workspace';
import type {State} from './types';

export type AgentTask={title:string;evidence:ChatContextRef&{quote:string}};
export type AgentDraft={requestId:string;clientId:string;summary:string;tasks:AgentTask[];ownerId:string;
  campaignId?:string;create:boolean;saved?:{campaignId:string;taskIds:string[]}};
export type AgentAnswer={engine:'ai';summary:string;tasks:AgentTask[]};

export function agentMembers(data:State,clientId:string){
  return data.members.filter(member=>member.role==='admin'||member.access?.includes(clientId));
}

