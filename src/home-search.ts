import type {Card} from './types';
import {normalizeSearch} from './workspace-search';

export type SearchDocument={name:string;text:string;id?:string;version?:number;kind?:'source'|'card';clientId?:string};
export type HomeQuestion={clientId:string;text:string;documents:SearchDocument[];publicTax?:boolean;web?:boolean};
export const CABINET_SCOPE='@cabinet';

const stopWords=new Set('avec avant avoir cabinet cette comment dans depuis doit dois dont est être faire faut information informations notre par pour puis quel quelle quels quelles que qui savoir sont sur tout une vos votre trouve trouver dossier dossiers client clients'.split(' ').map(normalizeSearch));

export function matchingPassages(question:string,documents:SearchDocument[],limit:number){
  const terms=[...new Set(normalizeSearch(question).match(/[a-z0-9]{3,}/g)??[])].filter(term=>!stopWords.has(term));
  return documents.flatMap(document=>{
    const title=normalizeSearch(document.name);
    const passages=document.text.match(/[^.!?\n]+[.!?]?/g)??[];
    return passages.map((passage,index)=>{
      const match=normalizeSearch(passage);
      const score=terms.reduce((sum,term)=>sum+(title.includes(term)?2:0)+(match.includes(term)?3:0),0);
      return {document,excerpt:passage.trim(),score,index};
    }).filter(result=>result.score>0&&result.excerpt).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,1);
  }).sort((a,b)=>b.score-a.score).slice(0,limit);
}

export function compareCards(question:string,cards:Card[],dossierNames?:ReadonlyMap<string,string>){
  return matchingPassages(question,cards.map(card=>({
    name:[card.title,card.client&&dossierNames?.get(card.client)].filter(Boolean).join(' '),
    text:card.content,id:card.id,
  })),5)
    .flatMap(({document,excerpt})=>{
      const card=cards.find(item=>item.id===document.id);
      return card?[{cardId:card.id,version:card.version,title:card.title,excerpt,sourceIds:card.sourceIds}]:[];
    });
}
