import {normalizeSearch} from './workspace-search';

export type TaxReference={title:string;date:string;reference:string;url:string};
type RecordWithText=TaxReference&{text:string};
let dataset:Promise<RecordWithText[]>|undefined;
const ignored=new Set('avec avant apres cette dans dont comme des est une les pour qui que quoi quels quelle quelles sont sur tout votre vous bofip puis nous dois doit trouver'.split(' '));

function loadBofip(){
  dataset??=fetch('/references/bofip-tva.json',{signal:AbortSignal.timeout(10000)})
    .then(response=>{
      if(!response.ok)throw new Error('La documentation BOFiP est temporairement indisponible.');
      return response.json() as Promise<RecordWithText[]>;
    }).catch(error=>{dataset=undefined;throw error});
  return dataset;
}

export async function findTaxReferences(question:string):Promise<TaxReference[]>{
  const words=[...new Set((normalizeSearch(question).match(/[a-z0-9]{3,}/g)??[]).filter(term=>!ignored.has(term)))].slice(0,18);
  const terms=words.length>1?words.filter(word=>word!=='tva'):words;
  if(!terms.length)return [];
  const corpus=await loadBofip();
  return corpus.flatMap(({title,date,reference,url,text})=>{
    if(!url.startsWith('https://bofip.impots.gouv.fr/bofip/'))return [];
    const heading=normalizeSearch(title+' '+reference);
    const content=normalizeSearch(text);
    const score=terms.reduce((sum,term)=>sum+(heading.includes(term)?6:content.includes(term)?1:0),0);
    return score>2?[{title,date,reference,url,score}]:[];
  }).sort((a,b)=>b.score-a.score||(b.date??'').localeCompare(a.date??'')).slice(0,3).map(({title,date,reference,url})=>({title,date,reference,url}));
}
