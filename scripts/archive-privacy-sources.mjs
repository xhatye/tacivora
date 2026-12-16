import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const out='artifacts/compliance-2026-12-04/public-legal-sources';await mkdir(out,{recursive:true});
const sources=[
 ['supabase-dpa','https://supabase.com/legal/customer-resources/data-processing-addendum'],
 ['supabase-transfers','https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq'],
 ['supabase-subprocessors','https://supabase.com/legal/subprocessors'],
 ['cloudflare-dpa','https://www.cloudflare.com/cloudflare-customer-dpa/'],
 ['cloudflare-terms','https://www.cloudflare.com/terms/'],
 ['cloudflare-subprocessors','https://www.cloudflare.com/gdpr/subprocessors/cloudflare-services/'],
 ['supabase-subprocessors-list','https://supabase.com/legal/subprocessor-list/October-12-2026.pdf'],
 ['cloudflare-ai-data','https://developers.cloudflare.com/workers-ai/platform/data-usage/'],
 ['clerk-dpa','https://clerk.com/legal/dpa'],['clerk-terms','https://clerk.com/legal/standard-terms'],
 ['clerk-subprocessors','https://clerk.com/legal/subprocessors'],
 ['clerk-trust-center','https://trust.clerk.com/'],
 ['netlify-dpa','https://www.netlify.com/pdf/netlify-dpa.pdf/'],
 ['netlify-terms','https://www.netlify.com/pdf/self-serve-subscription-agreement.pdf'],
 ['proton-dpa','https://proton.me/legal/dpa'],['proton-privacy','https://proton.me/legal/privacy'],
 ['checkly-terms','https://www.checklyhq.com/terms/'],['checkly-privacy','https://www.checklyhq.com/privacy/'],
 ['cnil-certification','https://www.cnil.fr/fr/quest-il-possible-de-faire-certifier'],
 ['cnil-aipd','https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd'],
];
const results=await Promise.all(sources.map(async([id,url])=>{
 try{const response=await fetch(url,{signal:AbortSignal.timeout(30000)}),bytes=Buffer.from(await response.arrayBuffer()),type=response.headers.get('content-type')||'';
  const file=id+(type.includes('pdf')?'.pdf':'.html');if(response.ok)await writeFile(out+'/'+file,bytes);
  return {id,url,finalUrl:response.url,status:response.status,contentType:type,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),file:response.ok?file:null};
 }catch{return {id,url,status:null,file:null,error:'Retrieval failed; consult original source. No account data or contract acceptance inferred.'}}
}));
const report={retrievedAt:new Date().toISOString(),scope:'Public sources only; an archived page is not proof of account-specific acceptance or audit approval.',sources:results};await writeFile(out+'/manifest.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({retrieved:results.filter(x=>x.status===200).length,total:results.length,failed:results.filter(x=>x.status!==200).map(x=>({id:x.id,status:x.status}))}));
