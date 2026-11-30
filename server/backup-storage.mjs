import {getStore} from '@netlify/blobs';

const allowed=path=>typeof path==='string'&&/^(tacivora-backups|tacivora-operations)\/[a-zA-Z0-9_.-]+$/.test(path);
export function createBackupStorage({env=process.env,blob,storeFactory=getStore}={}){
 const provider=env.TACIVORA_BACKUP_PROVIDER||(env.TACIVORA_HOSTING_PROVIDER==='supabase'?'netlify':'vercel');
 if(!['vercel','netlify'].includes(provider))throw Error('Fournisseur de sauvegarde inconnu.');
 const netlifyCredentials=env.TACIVORA_NETLIFY_SITE_ID&&env.TACIVORA_NETLIFY_BLOB_TOKEN
  ?{siteID:env.TACIVORA_NETLIFY_SITE_ID,token:env.TACIVORA_NETLIFY_BLOB_TOKEN}:null;
 const store=()=>storeFactory({name:'tacivora-backups-private',region:'eu-central-1',consistency:'strong',...netlifyCredentials});
 const vercel=()=>blob||import('@vercel/blob');
 const check=path=>{if(!allowed(path))throw Error('Chemin de sauvegarde refusé.');return path};
 return {
  provider,
  configured:()=>/^[a-f0-9]{64}$/i.test(env.TACIVORA_BACKUP_KEY||'')&&(provider==='netlify'?!!(netlifyCredentials||env.NETLIFY==='true'||env.NETLIFY_BLOBS_CONTEXT):!!env.BLOB_READ_WRITE_TOKEN),
  async readJson(path){check(path);if(provider==='netlify'){const value=await store().get(path,{type:'json'});if(value===null)throw Error('Sauvegarde privée introuvable.');return value}const r=await (await vercel()).get(path,{access:'private',useCache:false});if(r?.statusCode!==200)throw Error('Sauvegarde privée introuvable.');return new Response(r.stream).json()},
  async writeJson(path,value,{overwrite=false}={}){check(path);if(provider==='netlify'){const body=JSON.stringify(value),result=await store().set(path,body,{metadata:{bytes:Buffer.byteLength(body),uploadedAt:new Date().toISOString()},...(overwrite?{}:{onlyIfNew:true})});if(result.modified===false)throw Error('Une copie existe déjà sous cette référence.');return}await (await vercel()).put(path,JSON.stringify(value),{access:'private',addRandomSuffix:false,allowOverwrite:overwrite,contentType:'application/json',...(overwrite?{cacheControlMaxAge:0}:{})})},
  async inventory(prefix='tacivora-backups/'){if(prefix!=='tacivora-backups/')throw Error('Inventaire refusé.');if(provider==='vercel')return (await vercel()).list({prefix,limit:1000});const blobs=[];for await(const page of store().list({prefix,paginate:true})){for(const item of page.blobs){check(item.key);const info=await store().getMetadata(item.key);const metadata=info?.metadata;if(!metadata||!Number.isFinite(metadata.bytes)||!Number.isFinite(Date.parse(metadata.uploadedAt)))throw Error('Métadonnées de sauvegarde manquantes.');blobs.push({pathname:item.key,url:item.key,size:metadata.bytes,uploadedAt:metadata.uploadedAt});if(blobs.length>=1000)return {blobs,hasMore:true}}}return {blobs,hasMore:false}},
  async remove(paths){for(const path of paths){check(path);if(!path.startsWith('tacivora-backups/')||!path.endsWith('.enc.json'))throw Error('Suppression de sauvegarde refusée.')}if(provider==='netlify'){for(const path of paths)await store().delete(path)}else await (await vercel()).del(paths.map(path=>path))}
 };
}
