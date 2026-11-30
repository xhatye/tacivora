import {mkdir,writeFile} from 'node:fs/promises';

// DGFiP, BOFiP Impôts – publications en vigueur. Licence Ouverte 2.0.
const source = new URL('https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/bofip-vigueur/exports/json');
source.searchParams.set('where',"serie = 'TVA' AND type = 'Contenu'");
source.searchParams.set('select','titre,debut_de_validite,identifiant_juridique,permalien,contenu');
const response = await fetch(source,{signal:AbortSignal.timeout(30000)});
if(!response.ok)throw new Error(`Téléchargement BOFiP : HTTP ${response.status}`);
const rows = await response.json();
if(!Array.isArray(rows))throw new Error('Le jeu de données BOFiP ne contient pas de publications.');
const publications = rows.flatMap(row=>{
  if(!row.permalien?.startsWith('https://bofip.impots.gouv.fr/bofip/')||!row.titre||!row.identifiant_juridique)return [];
  const text=String(row.contenu??'').replace(/\[(?:node|lien):[^\]]+\]/g,'').replace(/\s+/g,' ').trim().slice(0,4800);
  return [{title:row.titre.trim(),date:row.debut_de_validite,reference:row.identifiant_juridique,url:row.permalien,text}];
});
if(publications.length<100)throw new Error('Le corpus TVA est incomplet. L’index existant reste disponible.');
const destination = new URL('../public/references/',import.meta.url);
await mkdir(destination,{recursive:true});
await writeFile(new URL('bofip-tva.json',destination),JSON.stringify(publications));
console.log(`${publications.length} références TVA indexées`);
