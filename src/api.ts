import type {State} from './types';
import {hostedApiRequest} from './hosted-api';
export let hostedDemo=window.location.pathname.replace(/\/+$/,'')==='/demo';
let tokenProvider:(()=>Promise<string|null>)|null=null;
export function configureApi(demo:boolean,provider?:()=>Promise<string|null>){hostedDemo=demo;tokenProvider=provider||null}
export async function api<T=any>(path:string,method='GET',body?:unknown):Promise<T>{
  if(hostedDemo){const{demoRequest}=await import('./demo');return demoRequest(path,method,body) as Promise<T>}
  const token=await tokenProvider?.();
  const {url,...transport}=hostedApiRequest(path);
  const r=await fetch(url,{...transport,method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
  if(!r.headers.get('content-type')?.includes('application/json'))throw new Error('Le serveur du cabinet ne répond pas correctement. Réessayez dans un instant.');
  const result=await r.json();if(!r.ok)throw Object.assign(new Error(result.error||'La demande a échoué.'),{status:r.status});return result;
}
export const loadState=()=>api<State>('/state');
export async function exportFile(clientId:string,format:string){
  if(hostedDemo){const{demoExport}=await import('./demo');return demoExport(clientId,format)}
  const token=await tokenProvider?.();
  const {url,...transport}=hostedApiRequest(`/clients/${clientId}/export?format=${format}`);
  const r=await fetch(url,{...transport,headers:token?{Authorization:'Bearer '+token}:{}});
  if(!r.ok)throw new Error('Impossible de préparer cet export.');
  const blob=await r.blob();download(blob,`tacivora-${clientId}.${format}`);
}
export function download(blob:Blob,name:string){const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
