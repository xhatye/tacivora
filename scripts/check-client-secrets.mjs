import {readFile,readdir} from 'node:fs/promises';
import {parseEnv} from 'node:util';

// Check known values only. Keep every distinct value when an env file overrides a name.
const candidates=new Map();
function collect(env){
  for(const [name,value] of Object.entries(env)){
    if(!/SECRET|TOKEN|PASSWORD|POSTGRES|DATABASE_URL|PRIVATE|SERVICE_ROLE|(^|_)KEY$/i.test(name)
      || /(PUBLISHABLE|ANON)_KEY$/i.test(name) || !value || value.length<=10)continue;
    candidates.set(value,name);
  }
}
collect(process.env);
for(const file of ['.env','.env.local','.env.production','.env.production.local','.env.netlify.local','.env.operations.local','.env.monitor.local','.stripe-local/runtime.env']){
  try{collect(parseEnv(await readFile(file,'utf8')))}
  catch(error){if(error.code!=='ENOENT')throw new Error('Lecture des variables impossible : '+file)}
}

let checkedFiles=0;
async function walk(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const path=dir+'/'+entry.name;
    if(entry.isDirectory()){await walk(path);continue}
    if(!entry.isFile())throw new Error('Fichier non standard dans la compilation.');
    const bytes=await readFile(path);
    for(const [value,name] of candidates){
      if(bytes.includes(Buffer.from(value)))throw new Error('Secret détecté dans la compilation : '+name);
    }
    checkedFiles++;
  }
}
await walk(process.env.TACIVORA_BUILD_DIR||'dist');
if(!checkedFiles)throw new Error('Aucun fichier à vérifier dans la compilation.');
console.log(JSON.stringify({
  checkedFiles,secretVariablesChecked:new Set(candidates.values()).size,
  secretValuesChecked:candidates.size,secretsInClient:candidates.size?false:null,
}));
