import {gemmaModel} from '../shared/workers-ai-models.mjs';

const supabaseHosted=()=>process.env.TACIVORA_HOSTING_PROVIDER==='supabase';
const flashLite={id:'google/gemini-3.1-flash-lite',label:'Gemini 3.1 Flash-Lite'};
const netlifyModels=[flashLite,{id:'google/gemini-3.5-flash',label:'Gemini 3.5 Flash'}];
const cloudflareRelay=()=>supabaseHosted()&&Boolean(process.env.TACIVORA_WORKERS_AI_URL);
export const directGeminiModels=()=>cloudflareRelay()?[gemmaModel]:netlifyModels;
export const aiProcessor=()=>cloudflareRelay()?'cloudflare-google':supabaseHosted()||process.env.TACIVORA_HOSTING_PROVIDER==='netlify'||process.env.NETLIFY==='true'
 ?'netlify-google':'vercel-google';
export const usesDirectGemini=()=>aiProcessor()!=='vercel-google';
const relayUrl=()=>cloudflareRelay()?process.env.TACIVORA_WORKERS_AI_URL:process.env.TACIVORA_GEMINI_RELAY_URL;
const relayUrlAllowed=()=>{
 try{
  const url=new URL(relayUrl());
  if(url.protocol!=='https:'||url.port||url.username||url.password||url.search||url.hash)return false;
  return cloudflareRelay()?/^tacivora-ai\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname)&&url.pathname==='/inference'
   :/^[a-z0-9-]+\.netlify\.app$/.test(url.hostname)&&url.pathname==='/.netlify/functions/gemini-relay';
 }catch{return false;}
};
const relayKey=()=>process.env.TACIVORA_GEMINI_RELAY_KEY;
export const directGeminiReady=()=>supabaseHosted()
 ?Boolean(relayKey()&&relayUrlAllowed())
 :Boolean(process.env.GEMINI_API_KEY&&process.env.GOOGLE_GEMINI_BASE_URL);

export async function callDirectGemini({system,prompt,schema,maxOutputTokens=1400,modelId=directGeminiModels()[0].id,audio,timeoutMs}){
 if(!directGeminiReady()||!directGeminiModels().some(model=>model.id===modelId))throw new Error('Gemini unavailable');
 if(supabaseHosted()){
  const defaultTimeout=maxOutputTokens >= 3500 && !audio ? 40000 : 21000;
  const duration=cloudflareRelay()&&!audio&&Number.isSafeInteger(timeoutMs)&&timeoutMs>0
   ?Math.min(timeoutMs,52000):defaultTimeout;
  const response=await fetch(relayUrl(),{method:'POST',redirect:'error',signal:AbortSignal.timeout(duration),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+relayKey()},
   body:JSON.stringify({system,prompt,schema,maxOutputTokens,modelId,audio:audio?Buffer.from(audio).toString('base64'):undefined})});
  if(!response.ok)throw new Error('Gemini relay refused the request');
  return response.json();
 }
 const base=new URL(process.env.GOOGLE_GEMINI_BASE_URL);
 if(base.protocol!=='https:')throw new Error('Unexpected Gemini URL');
 const url=base.href.replace(/\/$/,'')+'/v1beta/models/'+modelId.slice('google/'.length)+':generateContent';
 const parts=[{text:prompt}];
 if(audio)parts.push({inlineData:{mimeType:'audio/wav',data:Buffer.from(audio).toString('base64')}});
 const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(18000),
  headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},
  body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts}],
   generationConfig:{responseMimeType:'application/json',responseJsonSchema:schema,maxOutputTokens,thinkingConfig:{thinkingLevel:audio?'LOW':'MINIMAL'}}})});
 if(!response.ok)throw new Error('Gemini request rejected ('+response.status+')');
 const value=await response.json();
 const candidate=value.candidates?.[0];
 if(candidate?.finishReason!=='STOP')throw new Error('Incomplete Gemini result');
 const result=candidate.content.parts.filter(part=>!part.thought).map(part=>part.text??'').join('');
 return {output:JSON.parse(result),usage:{inputTokens:value.usageMetadata?.promptTokenCount||0,outputTokens:value.usageMetadata?.candidatesTokenCount||0},generationId:value.responseId||null};
}


