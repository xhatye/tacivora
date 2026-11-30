import {fail} from './cloud-store.mjs';
const graph='https://graph.microsoft.com/v1.0';
export async function providerJson(fetcher,url,accessToken,headers={}){
 const response=await fetcher(url,{headers:{Authorization:'Bearer '+accessToken,...headers},redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)fail(response.status===401||response.status===403?'Le fournisseur refuse cet accès. Vérifiez les permissions du compte.':response.status===429?'Le fournisseur demande de réessayer plus tard.':'Impossible de lire les données du fournisseur.',response.status===429?429:502);
 const parts=[];let length=0;const reader=response.body?.getReader();if(!reader)fail('Réponse fournisseur vide.',502);
 try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>2097152)fail('Réponse fournisseur trop volumineuse.',413);parts.push(value)}}finally{await reader.cancel().catch(()=>{})}
 try{return JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{fail('Réponse fournisseur invalide.',502)}
}
const identifier=value=>{if(typeof value!=='string'||!value||value.length>250||/[\s/?#\\]/.test(value))fail('Identifiant du dossier invalide.');return encodeURIComponent(value)};
export function createConnectionScope({fetcher=fetch}={}){
 const get=(path,token)=>providerJson(fetcher,graph+path,token);
 return {
  async browse(provider,token,{siteUrl,driveId,folderId}={}){

   if(provider==='googledrive'){
    const id=folderId||'root';if(!/^[-_a-zA-Z0-9]{1,200}$/.test(id))fail('Identifiant Google Drive invalide.');
    const current=await providerJson(fetcher,'https://www.googleapis.com/drive/v3/files/'+id+'?fields=id,name,mimeType,trashed&supportsAllDrives=true',token);if(current.trashed||current.mimeType!=='application/vnd.google-apps.folder'||typeof current.id!=='string')fail('Choisissez un dossier Google Drive.');
    const query=new URLSearchParams({q:"'"+id+"' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false",pageSize:'100',fields:'nextPageToken,files(id,name)',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});
    const result=await providerJson(fetcher,'https://www.googleapis.com/drive/v3/files?'+query,token);if(!Array.isArray(result.files))fail('Liste Google Drive invalide.',502);
    return {current:{id:current.id,name:String(current.name||'Mon Drive').slice(0,180)},folders:result.files.filter(row=>typeof row.id==='string'&&typeof row.name==='string').map(row=>({id:row.id,name:row.name.slice(0,180)})),truncated:!!result.nextPageToken};
   }
   if(provider==='outlook'){
    const root=folderId?'/me/mailFolders/'+identifier(folderId):'/me';const current=folderId?await get(root+'?$select=id,displayName',token):null;
    const result=await get(root+(folderId?'/childFolders':'/mailFolders')+'?$select=id,displayName&$top=100',token);if(!Array.isArray(result.value))fail('Liste Outlook invalide.',502);
    return {...(current?{current:{id:current.id,name:String(current.displayName||'Messages').slice(0,180)}}:{}),folders:result.value.filter(row=>typeof row.id==='string').map(row=>({id:row.id,name:String(row.displayName||'Messages').slice(0,180)})),truncated:!!result['@odata.nextLink']};
   }
   if(provider==='gmail'){
    const result=await providerJson(fetcher,'https://gmail.googleapis.com/gmail/v1/users/me/labels',token);
    if(!Array.isArray(result.labels))fail('Liste des libellés Gmail invalide.',502);
    return {labels:result.labels.filter(row=>row.type==='user'&&typeof row.id==='string'&&/^Label_[a-zA-Z0-9_-]+$/.test(row.id)&&typeof row.name==='string').map(row=>({id:row.id,name:row.name.slice(0,180)}))};
   }
   if(!['onedrive','sharepoint'].includes(provider))fail('Navigation indisponible.',404);
   if(!driveId){
    let result;
    if(provider==='onedrive')result=await get('/me/drives',token);
    else {
     let site;try{site=new URL(siteUrl)}catch{fail('Indiquez l’adresse du site SharePoint.')}
     if(site.protocol!=='https:'||!/^[-a-z0-9]+\.sharepoint\.com$/i.test(site.hostname)||site.username||site.password||site.port||site.search||site.hash||!/^\/(?:sites|teams)\/[^/]+\/?$/.test(site.pathname))fail('Utilisez l’adresse du site, par exemple https://cabinet.sharepoint.com/sites/equipe.');
     const ref=await get('/sites/'+site.hostname+':'+site.pathname.replace(/\/$/,'').split('/').map(encodeURIComponent).join('/'),token);
     result=await get('/sites/'+identifier(ref.id)+'/drives',token);
    }
    if(!Array.isArray(result.value))fail('Bibliothèques Microsoft invalides.',502);
    return {drives:result.value.slice(0,100).map(row=>({id:row.id,name:String(row.name||'Documents').slice(0,180)}))};
   }
   const root='/drives/'+identifier(driveId)+(folderId?'/items/'+identifier(folderId):'/root');
   const folder=await get(root,token);if(!folder.folder||!folder.id)fail('Choisissez un dossier Microsoft.');
   const result=await get(root+'/children?$select=id,name,folder&$top=100',token);if(!Array.isArray(result.value))fail('Liste des dossiers invalide.',502);
   return {current:{id:folder.id,name:String(folder.name||'Documents').slice(0,180)},folders:result.value.filter(row=>row.folder).map(row=>({id:row.id,name:String(row.name||'Dossier').slice(0,180)})),truncated:!!result['@odata.nextLink']};
  },
  async validate(provider,token,scope){
   if(provider==='googledrive'){
    if(typeof scope.folderId!=='string'||!/^[-_a-zA-Z0-9]{1,200}$/.test(scope.folderId))fail('Choisissez un dossier Google Drive.');
    const item=await providerJson(fetcher,'https://www.googleapis.com/drive/v3/files/'+scope.folderId+'?fields=id,name,mimeType,trashed&supportsAllDrives=true',token);if(item.id!==scope.folderId||item.trashed||item.mimeType!=='application/vnd.google-apps.folder')fail('Choisissez un dossier Google Drive.');return {folderId:item.id,name:String(item.name||'Documents').slice(0,180)};
   }
   if(provider==='outlook'){
    const item=await get('/me/mailFolders/'+identifier(scope.folderId)+'?$select=id,displayName',token);if(item.id!==scope.folderId)fail('Choisissez un dossier Outlook.');return {folderId:item.id,name:String(item.displayName||'Messages').slice(0,180)};
   }
   if(provider==='gmail'){
    if(typeof scope.labelId!=='string'||!/^Label_[a-zA-Z0-9_-]{1,200}$/.test(scope.labelId))fail('Choisissez un libellé Gmail dédié au dossier.');
    const label=await providerJson(fetcher,'https://gmail.googleapis.com/gmail/v1/users/me/labels/'+encodeURIComponent(scope.labelId),token);
    if(label.id!==scope.labelId||label.type!=='user'||typeof label.name!=='string')fail('Choisissez un libellé Gmail personnel valide.');
    return {labelId:label.id,name:label.name.slice(0,180)};
   }
   if(provider==='pennylane'){
    if(!/^\d{1,20}$/.test(String(scope.companyId)))fail('Identifiant de société Pennylane invalide.');
    const companyId=String(scope.companyId),headers={'X-Company-Id':companyId};
    const me=await providerJson(fetcher,'https://app.pennylane.com/api/external/v2/me',token,headers);
    if(String(me.company?.id)!==companyId)fail('La clé ou l’autorisation correspond à une autre société Pennylane.',409);
    const invoices=await providerJson(fetcher,'https://app.pennylane.com/api/external/v2/supplier_invoices?limit=1',token,headers);
    if(!Array.isArray(invoices.items))fail('La lecture des factures fournisseurs n’est pas autorisée.',502);
    return {companyId,name:String(me.company.name||'Société '+companyId).slice(0,180)};
   }
   if(!['onedrive','sharepoint'].includes(provider))fail('Périmètre non pris en charge.',404);
   const item=await get('/drives/'+identifier(scope.driveId)+'/items/'+identifier(scope.folderId),token);
   if(!item.folder||item.id!==scope.folderId)fail('Choisissez un dossier Microsoft.');
   return {driveId:scope.driveId,folderId:scope.folderId,name:String(item.name||'Documents').slice(0,180)};
  },
 };
}
