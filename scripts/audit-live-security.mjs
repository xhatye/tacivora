import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {parseEnv} from 'node:util';
const out='artifacts/compliance-2026-12-04';await mkdir(out,{recursive:true});
const base='https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api/api';
const evidence=[];
for(const [path,origin] of [['/health','https://www.tacivora.com'],['/state','https://www.tacivora.com'],['/state','https://foreign.example.invalid'],['/internal/monitor','https://www.tacivora.com']]){
 const response=await fetch(base+path+'?forceFunctionRegion=eu-west-3',{headers:{Origin:origin},signal:AbortSignal.timeout(30000)});
 evidence.push({path,origin,status:response.status,headers:Object.fromEntries(['access-control-allow-origin','cache-control','strict-transport-security','x-frame-options','x-content-type-options','referrer-policy'].map(k=>[k,response.headers.get(k)]))});await response.body?.cancel();
}
let secret;for(const f of ['.env.monitor.local','.env.netlify.local']){try{secret ||=parseEnv(await readFile(f,'utf8')).TACIVORA_MONITOR_SECRET}catch{}}
if(secret){const response=await fetch(base+'/internal/monitor?forceFunctionRegion=eu-west-3',{headers:{Authorization:'Bearer '+secret},signal:AbortSignal.timeout(30000)});const body=await response.json();evidence.push({path:'/internal/monitor',authenticated:true,status:response.status,service:body.service,backup:body.backup,documentaryIntake:body.documentaryIntake});}
const local=parseEnv(await readFile('.env.local','utf8'));
const publicKey=process.env.TACIVORA_AUDIT_PUBLIC_KEY||local.SUPABASE_ANON_KEY;
if(publicKey){for(const schema of ['net','tacivora_private']){const response=await fetch('https://otsaxjkftuqkphcbjnlu.supabase.co/rest/v1/',{headers:{apikey:publicKey,'Accept-Profile':schema},signal:AbortSignal.timeout(30000)});const body=await response.json();const reason=String(body.message||body.error||'').replaceAll(publicKey,'[redacted]').slice(0,160);evidence.push({path:'/rest/v1/',schema,status:response.status,code:body.code,reason});}}
await writeFile(out+'/live-http.json',JSON.stringify({checkedAt:new Date().toISOString(),evidence},null,2));console.log(JSON.stringify(evidence));
