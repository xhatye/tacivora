import type {State} from './types';
import {gemmaModel} from '../shared/workers-ai-models.mjs';

export type ChatModel={id:string;label:string;provider:string;limit:number;enabled:boolean;binding:string;policyUrl:string;host:string;version:string;eu:boolean;euOnly:boolean;revision:number};
export const modelEvent='tacivora-chat-model';
// The published account and chat may load as separate bundles.
const registry=globalThis as typeof globalThis & {tacivoraChatSelection?:Map<string,string>};
const selections=registry.tacivoraChatSelection??=new Map<string,string>();
const key=(d:State)=>JSON.stringify([d.tenant.id,d.user.id]);
export function modelsFor(data:State){
 const base=data.ai?.models?.find(m=>m.id===data.ai?.model)||gemmaModel;
 const others=data.demo?[]:data.ai?.chatModels?.filter(m=>m.enabled)??[];
 const all=[{...base,label:base.label.replace(' de Google',''),provider:'Google',eu:false},...others];
 const selected=all.find(m=>m.id===selections.get(key(data)))||all[0];
 return {all,selected,base};
}
export function selectModel(data:State,id:string){
 selections.set(key(data),id);
 window.dispatchEvent(new Event(modelEvent));
}
export function providerName(model:{id:string;provider:string}){
 return model.provider==='Private'?model.id.split('/')[0]==='Qwen'?'Qwen':'DeepSeek':model.provider;
}
export function byProvider<T extends {id:string;provider:string}>(all:T[]){
 const names=[...new Set(all.map(providerName))];
 return names.map(name=>({name,models:all.filter(m=>providerName(m)===name)}));
}
