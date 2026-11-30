import {randomBytes,pbkdf2Sync,createCipheriv,createDecipheriv} from 'node:crypto';
const format='tacivora-portable-backup-key-v1';
const rounds=600000;
function passwordCheck(password){if(typeof password!=='string'||password.length<14||password.length>1024)throw Error('Choisissez une phrase secrète de 14 caractères minimum.');}
export function sealRecoveryKey(keyHex,password){
 passwordCheck(password);if(!/^[a-f0-9]{64}$/i.test(keyHex||''))throw Error('Clé de sauvegarde invalide.');
 const salt=randomBytes(16),iv=randomBytes(12),derived=pbkdf2Sync(password,salt,rounds,32,'sha256'),plain=Buffer.from(keyHex,'hex');
 try{const cipher=createCipheriv('aes-256-gcm',derived,iv);cipher.setAAD(Buffer.from(format));const ciphertext=Buffer.concat([cipher.update(plain),cipher.final()]);return {format,kdf:'PBKDF2-SHA256',rounds,salt:salt.toString('hex'),iv:iv.toString('hex'),tag:cipher.getAuthTag().toString('hex'),ciphertext:ciphertext.toString('hex')}}finally{derived.fill(0);plain.fill(0)}
}
export function openRecoveryKey(capsule,password){
 passwordCheck(password);
 if(capsule?.format!==format||capsule.kdf!=='PBKDF2-SHA256'||capsule.rounds!==rounds||!/^([a-f0-9]{32})$/i.test(capsule.salt||'')||!/^([a-f0-9]{24})$/i.test(capsule.iv||'')||!/^([a-f0-9]{32})$/i.test(capsule.tag||'')||!/^([a-f0-9]{64})$/i.test(capsule.ciphertext||''))throw Error('Capsule de récupération invalide.');
 const derived=pbkdf2Sync(password,Buffer.from(capsule.salt,'hex'),rounds,32,'sha256');let plain;
 try{const cipher=createDecipheriv('aes-256-gcm',derived,Buffer.from(capsule.iv,'hex'));cipher.setAAD(Buffer.from(format));cipher.setAuthTag(Buffer.from(capsule.tag,'hex'));plain=Buffer.concat([cipher.update(Buffer.from(capsule.ciphertext,'hex')),cipher.final()]);return plain.toString('hex')}catch{throw Error('Phrase secrète incorrecte ou capsule altérée.')}finally{derived.fill(0);plain?.fill(0)}
}
