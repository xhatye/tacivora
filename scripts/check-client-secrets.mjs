import {readFile,readdir} from 'node:fs/promises';
import {parseEnv} from 'node:util';
const candidates={};for(const file of ['.env.local','.env.production.local','.env.netlify.local','.env.operations.local','.env.monitor.local','.stripe-local/runtime.env']){try{Object.assign(candidates,parseEnv(await readFile(file,'utf8')))}catch{}}
const secretNames=Object.keys(candidates).filter(k=>/SECRET|TOKEN|PASSWORD|POSTGRES|PRIVATE|SERVICE_ROLE|(^|_)KEY$/.test(k)&&!/(PUBLISHABLE|ANON)_KEY$/.test(k));
const files=[];async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+entry.name;if(entry.isDirectory())await walk(path);else files.push(path)}}await walk(process.env.TACIVORA_BUILD_DIR||'dist');
for(const file of files){const bytes=await readFile(file);for(const name of secretNames){if(candidates[name]?.length>10&&bytes.includes(Buffer.from(candidates[name])))throw new Error('Secret détecté dans la compilation : '+name)}}
console.log(JSON.stringify({checkedFiles:files.length,secretVariablesChecked:secretNames.length,secretsInClient:false}));
