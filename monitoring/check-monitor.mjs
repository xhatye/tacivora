// Run from an external host; no database, backup key or broad Vercel token required.
export async function checkMonitor({origin,secret,fetcher=fetch}){
 const u=new URL(origin);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('Origine HTTPS requise.');
 if(!secret||secret.length<32)throw Error('Secret de surveillance absent.');
 for(const path of ['/api/health','/api/internal/monitor']){
  const r=await fetcher(new URL(path,u),{headers:path.endsWith('monitor')?{Authorization:'Bearer '+secret}:{},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(r.status!==200)throw Error(path.endsWith('monitor')?'Sauvegarde ou service à vérifier.':'Service indisponible.');
  const data=await r.json();if(data.ok!==true)throw Error('État de service non confirmé.');
 }
 return {ok:true,checkedAt:new Date().toISOString()};
}
if(process.argv[1]?.endsWith('check-monitor.mjs'))checkMonitor({origin:process.env.TACIVORA_ORIGIN||'https://www.tacivora.com',secret:process.env.TACIVORA_MONITOR_SECRET}).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e.message);process.exitCode=1});
