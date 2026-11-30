import type {Client,State} from './types';
export function canUseDossierAi(data:State,client?:Client){
 return !!client&&!!data.ai?.enabled&&(client.dataScope==='fictional'||client.dataScope==='real'&&data.ai.realDataEnabled===true);
}
