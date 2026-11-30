import {gemmaModel} from '../shared/workers-ai-models.mjs';

const MAX_BODY_BYTES = 1_500_000;
const json = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});

async function authorized(request,key){
 if(typeof key!=='string'||key.length<32)return false;
 const encode=value=>new TextEncoder().encode(value);
 const [received,expected]=await Promise.all([
  crypto.subtle.digest('SHA-256',encode(request.headers.get('Authorization')||'')),
  crypto.subtle.digest('SHA-256',encode('Bearer '+key)),
 ]);
 return crypto.subtle.timingSafeEqual(received,expected);
}

export default {
 async fetch(request,env){
  if(new URL(request.url).pathname!=='/inference')return json({error:'Not found'},404);
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  if(!await authorized(request,env.TACIVORA_AI_RELAY_KEY))return json({error:'Unauthorized'},401);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON'},415);
  try{
   const raw=await request.arrayBuffer();
   if(raw.byteLength>MAX_BODY_BYTES)return json({error:'Request too large'},413);
   const {system,prompt,schema,maxOutputTokens,modelId,audio}=JSON.parse(new TextDecoder().decode(raw));
   if(modelId!==gemmaModel.id||typeof system!=='string'||system.length>8000||typeof prompt!=='string'||prompt.length>48000||schema?.type!=='object')return json({error:'Invalid request'},400);
   if(audio!==undefined){
    if(typeof audio!=='string'||audio.length>1_400_000)return json({error:'Invalid audio'},400);
    const result=await env.AI.run('@cf/openai/whisper-large-v3-turbo',{audio,language:'fr',task:'transcribe',vad_filter:true});
    if(typeof result.text!=='string')return json({error:'Speech recognition unavailable'},502);
    return json({output:{transcript:result.text},usage:{inputTokens:0,outputTokens:0},generationId:null});
   }
   const limit=Number.isInteger(maxOutputTokens)?Math.min(3500,Math.max(100,maxOutputTokens)):1400;
   const result=await env.AI.run(gemmaModel.id,{
    messages:[{role:'system',content:system+'\nRetourne uniquement un objet JSON conforme à ce schéma : '+JSON.stringify(schema)},{role:'user',content:prompt}],
    response_format:{type:'json_object'},
    max_completion_tokens:limit,
    chat_template_kwargs:{enable_thinking:false},
    store:false,
    temperature:0.2,
   });
   const value=result.response??result.choices?.[0]?.message?.content;
   const output=typeof value==='string'?JSON.parse(value.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')):value;
   if(!output||typeof output!=='object'||Array.isArray(output))return json({error:'Invalid model output'},502);
   return json({output,usage:{inputTokens:result.usage?.prompt_tokens||0,outputTokens:result.usage?.completion_tokens||0},generationId:result.id||null});
  }catch(error){
   const category=error instanceof SyntaxError?'output-format':/schema|response_format|validation|invalid request/i.test(error?.message||'')?'model-parameters':/capacity|limit|429/i.test(error?.message||'')?'capacity':'inference';
   console.error('Tacivora Workers AI request failed',category);
   return json({error:'Inference temporarily unavailable',category},503);
  }
 },
};
