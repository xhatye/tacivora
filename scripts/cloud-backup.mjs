import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {database} from '../server/cloud-store.mjs';
import {captureSnapshot,sealSnapshot,openSnapshot,rehearseSnapshot} from '../server/backup.mjs';

const[mode,file]=process.argv.slice(2);
if(!['backup','rehearse'].includes(mode)||!file)throw new Error('Usage : cloud-backup.mjs backup|rehearse <chemin-explicite>. La clé doit être fournie par TACIVORA_BACKUP_KEY.');
const path=resolve(file);if(!/\.enc\.json$/i.test(path))throw new Error('Utilisez une extension .enc.json pour la sauvegarde chiffrée.');
try{
 if(mode==='backup'){const snapshot=await captureSnapshot(database());const envelope=sealSnapshot(snapshot,process.env.TACIVORA_BACKUP_KEY);await writeFile(path,JSON.stringify(envelope),{flag:'wx',mode:0o600});console.log(JSON.stringify({backupWritten:true,encrypted:true,tables:Object.fromEntries(Object.entries(snapshot.tables).map(([k,v])=>[k,v.length]))}))}
 else{const snapshot=openSnapshot(JSON.parse(await readFile(path,'utf8')),process.env.TACIVORA_BACKUP_KEY);console.log(JSON.stringify(await rehearseSnapshot(database(),snapshot)))}
}finally{await database().end()}
