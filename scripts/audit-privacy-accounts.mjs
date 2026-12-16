// Read-only account/configuration checks. Never print identities, credentials or user objects.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {createClerkClient} from '@clerk/backend';
const out='artifacts/compliance-2026-12-04';await mkdir(out,{recursive:true});
const credentials=new Map();
for(const file of ['.env.local','.env.production.local','.env.netlify.local']){
 try{const env=parseEnv(await readFile(file,'utf8'));if(env.CLERK_SECRET_KEY&&!credentials.has(env.CLERK_SECRET_KEY))credentials.set(env.CLERK_SECRET_KEY,{file,publishableKey:env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY||env.VITE_CLERK_PUBLISHABLE_KEY});}catch{}
}
const evidence=[];
for(const [secretKey,config] of credentials){
 const production=secretKey.startsWith('sk_live_');
 if(!production)continue;
 try{
  const client=createClerkClient({secretKey,publishableKey:config.publishableKey});
  const instance=await client.instance.get();
  evidence.push({provider:'Clerk',credentialSource:config.file,environment:instance.environmentType,allowedOrigins:instance.allowedOrigins,scope:'Application instance only. Does not verify MFA of Clerk dashboard administrators.',checked:true});
 }catch(error){evidence.push({provider:'Clerk',production,checked:false,status:error.status??null,reason:'Read-only instance check failed; no user data fetched.'});}
}
if(!evidence.length)evidence.push({provider:'Clerk',checked:false,reason:'No production instance credential available in the selected local configurations.'});
const report={checkedAt:new Date().toISOString(),readOnly:true,evidence};
await writeFile(out+'/account-checks.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
