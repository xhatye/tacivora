import {api} from './api';
import {hostedApiRequest} from './hosted-api';

export type AiWindow={kind:'daily'|'weekly';limit:number;used:number;remaining:number;saturated:boolean;resetAt:string};
export type AiWindowUsage={windows:AiWindow[];scope?:string;blockedBy?:{kind:string;message:string;resetAt:string}[]};
export async function readAiWindows(demo:boolean,signal:AbortSignal):Promise<AiWindowUsage>{
 if(!demo)return api<AiWindowUsage>('/ai/usage');
 const {url,...transport}=hostedApiRequest('/public/ai-usage');
 const response=await fetch(url,{...transport,signal,cache:'no-store'});
 if(!response.ok)throw new Error('Compteurs indisponibles');
 const result=await response.json() as AiWindowUsage;
 if(!Array.isArray(result.windows)||!['daily','weekly'].every(kind=>result.windows.some(item=>
  item.kind===kind&&Number.isFinite(item.limit)&&item.limit>0&&Number.isFinite(item.used)&&Number.isFinite(item.remaining)&&Number.isFinite(Date.parse(item.resetAt)))))throw new Error('Compteurs indisponibles');
 return result;
}
