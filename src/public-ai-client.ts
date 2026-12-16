import {hostedApiRequest} from './hosted-api';

export type PublicAiAnswer={
  paragraphs:string[];
  links:{href:string;label:string}[];
  engine:'ai';
};

export async function askPublicAi<T>(route:'assistant'|'demo-answer'|'demo-vat-draft'|'demo-transcribe'|'demo-instruction'|'demo-context-chat'|'demo-ontology-chat',data:unknown,signal?:AbortSignal):Promise<T>{
  try{
  const {url,...transport}=hostedApiRequest('/public/'+route);
  const response=await fetch(url,{
    ...transport,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal,
  });
  const result=await response.json().catch(()=>null);
  if(!response.ok||!result||result.engine!=='ai'){
    let message=result?.error||'L’IA est momentanément indisponible. Réessayez dans quelques instants.';
    if(response.status===429&&typeof result?.retryAt==='string'){
      const retryAt=new Date(result.retryAt);
      if(retryAt.getTime()>Date.now()){
        const date=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeStyle:'short'}).format(retryAt);
        message+=' Réessayez à partir du '+date+'.';
      }
    }
    throw Object.assign(new Error(message),{status:response.status});
  }
  return result as T;
  }finally{window.dispatchEvent(new Event('tacivora:ai-usage-change'))}

}


