import type {Card} from './types';

export function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr').trim();
}

function searchWords(value:string){
  return normalizeSearch(value).match(/[\p{L}\p{N}]+/gu)??[];
}

export function searchRelevance(query:string,title:string,keywords=''){
  const terms=[...new Set(searchWords(query))];
  if(!terms.length)return 0;
  const normalized=searchWords(title).join(' ');
  const phrase=searchWords(query).join(' ');
  if(normalized===phrase)return 16;
  if(normalized.startsWith(phrase))return 12;
  if(normalized.includes(phrase)&&phrase.length>1)return 9;
  const words=searchWords(title+' '+keywords);
  if(terms.every(term=>words.some(word=>word.startsWith(term))))return 6;
  if(terms.every(term=>term.length>1&&words.some(word=>word.includes(term))))return 3;
  return 0;
}

export const starterQuestions=[
  'Où trouver les justificatifs en attente ?',
  'Quels contrôles effectuer sur ce dossier ?',
  'Par quoi commencer la reprise ?',
];

const questionTopics=[
  {text:starterQuestions[0],keywords:'pieces manquantes documents ged depot factures'},
  {text:starterQuestions[1],keywords:'verification verifier rapprochement controle'},
  {text:starterQuestions[2],keywords:'passation checklist demarrage priorites'},
  {text:'Quelle sera la prochaine échéance de TVA ?',keywords:'delai date declaration calendrier limite'},
  {text:'Quelle sera la prochaine action à effectuer ?',keywords:'tache etape suivi priorite'},
  {text:'Qui contacter pour les pièces manquantes ?',keywords:'interlocuteur responsable contact relancer client'},
  {text:'Quel est le dernier contrôle qui a été fait ?',keywords:'verification rapprochement'},
  {text:'Quels points restent à clarifier avant la reprise ?',keywords:'blocage questions ouvertes suivi'},
];
const fillerWords=new Set('au avant ce cela comment dans de des du en est la le les me ou par pour que quel quelle quels qui sera sont sur un une vous'.split(' '));

export function suggestQuestions(draft:string,cards:Card[]){
  const query=searchWords(draft).join(' ');
  if(query.length<2||!cards.length)return [];
  const terms=[...new Set(searchWords(draft))].filter(word=>word.length>=2&&!fillerWords.has(word));
  const candidates=[...questionTopics,...cards.map(card=>({text:'Que dit la fiche « '+card.title+' » ?',keywords:''}))];
  return [...new Map(candidates.map(candidate=>[candidate.text,candidate])).values()]
    .map(({text,keywords})=>{
      const title=searchWords(text).join(' ');
      const words=searchWords(text+' '+keywords);
      const score=(title.startsWith(query)?4:0)+terms.filter(term=>words.some(word=>word.startsWith(term))).length;
      return {text,score:title===query?0:score};
    })
    .filter(candidate=>candidate.score>0)
    .sort((first,second)=>second.score-first.score)
    .slice(0,3)
    .map(candidate=>candidate.text);
}
