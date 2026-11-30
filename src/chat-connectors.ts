import {checkedText,MAX_FILE_BYTES,plainText} from './document-limits';
import {extractDocument} from './document-input';
import type {SearchDocument} from './home-search';

export const connectors=[
  {id:'googledrive',name:'Google Drive',description:'Google Docs et documents d’un dossier Drive'},
  {id:'outlook',name:'Outlook',description:'Messages d’un dossier Outlook choisi'},
  {id:'sharepoint',name:'SharePoint',description:'Procédures, notes de passation et documents partagés'},
  {id:'onedrive',name:'OneDrive',description:'Documents et justificatifs de votre espace de travail'},
  {id:'pennylane',name:'Pennylane',description:'Exports de suivi et documents du dossier comptable'},
  {id:'bofip',name:'BOFiP',description:'Références publiques du BOFiP sur la TVA'},
  {id:'gmail',name:'Gmail',description:'Texte d’un message que vous choisissez'},
] as const;

export type ConnectorId=(typeof connectors)[number]['id'];
export const connectorIds=connectors.map(connector=>connector.id);
export function connectorName(id:ConnectorId){return connectors.find(connector=>connector.id===id)?.name??id}

export async function chatAttachment(file:File,connector?:ConnectorId):Promise<SearchDocument>{
  const ext=file.name.split('.').pop()?.toLowerCase();
  const name=connector?`${connectorName(connector)} · ${file.name}`:file.name;
  if(ext==='eml'||ext==='csv'||ext==='tsv'){
    if(!file.size||file.size>MAX_FILE_BYTES)throw new Error('Le fichier doit faire moins de 1 Mo.');
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(ext==='eml'){
      const {default:PostalMime}=await import('postal-mime');
      const message=await PostalMime.parse(bytes,{maxHeadersSize:32768,maxNestingDepth:12});
      const text=checkedText(message.text??'');
      return {name:message.subject?`${connector==='outlook'?'Outlook':'Gmail'} · ${message.subject.slice(0,180)}`:name,text};
    }
    return {name,text:checkedText(plainText(bytes))};
  }
  const doc=await extractDocument(file);
  return {name,text:doc.content};
}

export function demoConnectorDocument(id:Exclude<ConnectorId,'bofip'>,client:string):SearchDocument{
  const samples={
    googledrive:'Le document de collecte précise que les pièces sont attendues le 20 juin. La date doit être comparée au dernier échange du dossier.',
    outlook:'Objet : pièces de juin. Le client annonce un envoi des justificatifs le 24 juin. La nouvelle date reste à confirmer.',
    sharepoint:'La procédure de collecte prévoit de comparer chaque vendredi les justificatifs reçus à la liste des pièces manquantes.',
    onedrive:'Les justificatifs en attente sont suivis dans le tableau des pièces à recevoir, avec le nom du responsable et la date de relance.',
    pennylane:'Le suivi fictif du dossier indique deux factures fournisseurs à vérifier et une pièce justificative à demander avant la prochaine revue.',
    gmail:'Objet : justificatifs manquants. Le client confirme que les deux factures fournisseurs seront transmises vendredi. Le responsable doit mettre à jour la liste des pièces à recevoir.',
  };
  return {name:`${connectorName(id)} · Exemple fictif · ${client}`,text:`Pour le dossier ${client}, ${samples[id][0].toLowerCase()+samples[id].slice(1)}`};
}
