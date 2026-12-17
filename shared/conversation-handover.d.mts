type Topic='workflow'|'owner'|'deadline'|'tool'|'blocker'|'evidence';
type Item=({kind:'conversation';quote:string}|{kind:'card'|'source';id:string;version:number;quote:string;sourceTitle?:string})&{topic?:Topic};
export const handoverDraftTopics:Readonly<Record<Topic,string>>;
export function conversationHandoverDraftText(items:readonly Item[],missingFields?:readonly Topic[]):string;
export function saveConversationHandoverDraft(store:Record<string,unknown>,user:Record<string,unknown>,service:{client(id:string):Promise<unknown>;captureInstruction(id:string,body:Record<string,unknown>):Promise<unknown>},clientId:string,body:unknown):Promise<{draft:{id:string;version:number;title:string;status:'draft'}}>;
export function projectConversationHandoverCards<T>(cards:T[],sources:unknown[],user:Record<string,unknown>):T[];
export function requireCurrentConversationHandoverEvidence(store:Record<string,unknown>,card:unknown):Promise<void>;
