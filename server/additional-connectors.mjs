import {createHash} from 'node:crypto';
import {fail} from './cloud-store.mjs';
import {providerJson} from './connection-scope.mjs';
import {checkedText,plainText,MAX_FILE_BYTES} from './generated/document-limits.mjs';
const drive='https://www.googleapis.com/drive/v3/files',graph='https://graph.microsoft.com/v1.0';
const sha=x=>createHash('sha256').update(x).digest('hex');
export function driveIdentifier(value){if(typeof value!=='string'||!/^[-_a-zA-Z0-9]{1,200}$/.test(value))fail('Identifiant Google Drive invalide.');return value}
export function mailIdentifier(value){if(typeof value!=='string'||!/^[-_a-zA-Z0-9+=]{1,250}$/.test(value))fail('Identifiant Outlook invalide.');return encodeURIComponent(value)}
export async function readAdditionalConnection(c,{fetcher=fetch}={}){
 const access=c.credentials?.accessToken;if(typeof access!=='string'||!access)fail('Reconnectez ce compte.',409);
 const json=url=>providerJson(fetcher,url,access),documents=[],skipped=[];
 const namespace=c.provider+':'+sha(JSON.stringify([c.tenantId,c.clientId,c.folderId]))+':';
 if(c.provider==='googledrive'){
  const folder=driveIdentifier(c.folderId),params=new URLSearchParams({q:`'${folder}' in parents and trashed = false`,pageSize:'21',fields:'nextPageToken,files(id,name,mimeType,size,version,parents,trashed)',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});
  const root=await json(drive+'/'+folder+'?fields=id,mimeType,trashed&supportsAllDrives=true');if(root.id!==folder||root.trashed||root.mimeType!=='application/vnd.google-apps.folder')fail('Le dossier Google Drive n’est plus accessible.',409);
  const list=await json(drive+'?'+params);if(!Array.isArray(list.files))fail('Liste Google Drive invalide.',502);
  if(list.nextPageToken||list.files.length>20)fail('Ce dossier contient plus de 20 éléments. Choisissez un sous-dossier plus ciblé.',413);
  for(const item of list.files){
   driveIdentifier(item.id);if(typeof item.name!=='string'||!Array.isArray(item.parents)||!item.parents.includes(folder)||item.trashed||typeof item.version!=='string')fail('Un fichier a changé de dossier. Relancez la lecture.',409);
   const native=item.mimeType==='application/vnd.google-apps.document',text=/\.(txt|md)$/i.test(item.name);
   if(!native&&!text){skipped.push({name:item.name.slice(0,180),reason:'Joindre ce format depuis l’import de fichiers.'});continue;}
   if(!native&&(!Number.isFinite(Number(item.size))||Number(item.size)>MAX_FILE_BYTES))fail('Document Google Drive supérieur à 1 Mo.',413);
   const url=native?drive+'/'+item.id+'/export?mimeType=text%2Fplain':drive+'/'+item.id+'?alt=media&supportsAllDrives=true';
   const response=await fetcher(url,{headers:{Authorization:'Bearer '+access},redirect:'error',signal:AbortSignal.timeout(20000)});if(!response.ok)fail('Impossible de télécharger ce document Google Drive.',502);
   const reader=response.body?.getReader();if(!reader)fail('Document Google Drive vide.',502);let bytes=0;const chunks=[];try{for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>MAX_FILE_BYTES)fail('Document Google Drive supérieur à 1 Mo.',413);chunks.push(value);}}finally{await reader.cancel().catch(()=>{})}
   const latest=await json(drive+'/'+item.id+'?fields=id,version,parents,trashed&supportsAllDrives=true');if(latest.version!==item.version||latest.trashed||!latest.parents?.includes(folder))fail('Un document Google Drive a changé pendant la lecture.',409);
   const content=checkedText(plainText(Buffer.concat(chunks)));documents.push({name:('Google Drive · '+item.name).slice(0,180),type:native?'txt':item.name.split('.').pop().toLowerCase(),content,externalKey:namespace+sha(item.id)});
   if(documents.reduce((n,d)=>n+d.content.length,0)>600000)fail('Le lot dépasse la limite de texte.',413);
  }
 }else if(c.provider==='outlook'){
  const folder=mailIdentifier(c.folderId),list=await json(graph+'/me/mailFolders/'+folder+'/messages?$select=id&$top=21');if(!Array.isArray(list.value))fail('Liste Outlook invalide.',502);if(list['@odata.nextLink']||list.value.length>20)fail('Ce dossier contient plus de 20 messages. Choisissez un dossier plus ciblé.',413);
  for(const ref of list.value){const id=mailIdentifier(ref.id),mail=await providerJson(fetcher,graph+'/me/messages/'+id+'?$select=id,subject,body,parentFolderId,changeKey',access,{Prefer:'outlook.body-content-type="text"'});if(mail.id!==ref.id||mail.parentFolderId!==c.folderId)fail('Le message a quitté le dossier Outlook choisi.',409);if(mail.body?.contentType?.toLowerCase()!=='text'||typeof mail.body.content!=='string')fail('Le message Outlook n’est pas disponible en texte.',502);const content=mail.body.content.trim();if(content.length<20)continue;const text=checkedText(content);const latest=await json(graph+'/me/messages/'+id+'?$select=id,parentFolderId,changeKey');if(!mail.changeKey||latest.changeKey!==mail.changeKey||latest.parentFolderId!==c.folderId)fail('Le message Outlook a changé pendant la lecture.',409);documents.push({name:('Outlook · '+(mail.subject||'Message')).slice(0,180),type:'txt',content:text,externalKey:namespace+sha(ref.id)});if(documents.reduce((n,d)=>n+d.content.length,0)>600000)fail('Le lot dépasse la limite de texte.',413);}
 }else fail('Connecteur inconnu.',404);
 return Object.assign(documents,{skipped});
}
