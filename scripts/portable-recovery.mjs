// Invoked by recovery-key.ps1; neither key nor passphrase is printed or written in plaintext.
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sealRecoveryKey,openRecoveryKey} from './portable-recovery-crypto.mjs';
import {openSnapshot} from '../server/backup.mjs';
const key=process.env.TACIVORA_BACKUP_KEY,pass=process.env.TACIVORA_RECOVERY_PASSPHRASE;
delete process.env.TACIVORA_RECOVERY_PASSPHRASE;
if(process.argv[2]==='verify'){
 const dir=pathToFileURL(resolve(process.argv[3])+ '/');
 const capsule=JSON.parse(await fs.readFile(new URL('portable-key.enc.json',dir),'utf8'));
 const recovered=openRecoveryKey(capsule,pass);
 const snapshot=JSON.parse(await fs.readFile(new URL('latest.enc.json',dir),'utf8'));
 const decoded=openSnapshot(snapshot,recovered);
 console.log(JSON.stringify({portableCapsuleVerified:true,snapshotDecryptionVerified:true,snapshotAt:decoded.createdAt,windowsProfileRequired:false,keyPrinted:false}));
 process.exit(0);
}
const capsule=sealRecoveryKey(key,pass),recovered=openRecoveryKey(capsule,pass);
if(recovered!==key?.toLowerCase())throw Error('La vérification de la capsule a échoué.');
const dir=new URL('../.recovery/offline/',import.meta.url),snapshotPath=new URL('latest.enc.json',dir);
const snapshot=JSON.parse(await fs.readFile(snapshotPath,'utf8'));
openSnapshot(snapshot,recovered);
const target=new URL('portable-key.enc.json',dir);
await fs.writeFile(target,JSON.stringify(capsule),{flag:'wx',mode:0o600});
await fs.writeFile(new URL('LISEZ-MOI.txt',dir),'Tacivora — récupération portable\nCopier ce dossier sur un support de secours protégé hors de cet ordinateur. Conserver la phrase secrète séparément. Aucun secret en clair dans ce dossier.\nLa capsule portable-key.enc.json protège la clé ; latest.enc.json est la copie des données chiffrées. Utiliser scripts/portable-recovery-crypto.mjs pour déchiffrer la clé en mémoire avec la phrase, puis scripts de reprise vers une base isolée. Ne jamais afficher la clé. Les identités Clerk et accès aux prestataires sont distincts.\n');
console.log(JSON.stringify({portableCapsuleCreated:true,snapshotDecryptionVerified:true,keyPrinted:false,passphrasePrinted:false,offDeviceCopyVerified:false}));
