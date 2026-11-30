import {normalizeGuideText} from './public-guide';
import type {SearchDocument} from './home-search';
import type {View} from './types';

export type ChatContextRef={id:string;version:number;kind:'source'|'card'};
export type ChatRevision={id:string;version:number;before:string;after:string};
export type ChatContextAnswer={
  engine:'ai';
  answer:string;
  references:(ChatContextRef&{quote:string})[];
  revision?:ChatRevision;
};

export function workbenchDate(date:string){
  const value=new Date(date);
  if(Number.isNaN(value.getTime()))return '';
  const today=new Date();
  const yesterday=new Date(today);
  yesterday.setDate(yesterday.getDate()-1);
  if(value.toDateString()===today.toDateString())return 'Aujourd’hui';
  if(value.toDateString()===yesterday.toDateString())return 'Hier';
  return value.toLocaleDateString('fr-FR',{day:'numeric',month:'short',...(value.getFullYear()===today.getFullYear()?{}:{year:'numeric'})});
}

export function chatWantsRevision(question:string){
  const text=normalizeGuideText(question);
  const request=text.replace(/^(?:peux tu|pourrais tu|merci de|stp|est ce que tu peux) /u,'');
  if(/^(?:reformule|reformuler|ajoute|ajouter)\b/u.test(request))return /\b(?:document|source|ce passage|ce texte|dans le texte)\b/u.test(request);
  return /^(?:modifier|modifie|reecrire|reecris|corriger|corrige|remplacer|remplace|mets a jour|mettre a jour)\b/u.test(request);
}

export function literalRevision(question:string,document:SearchDocument):ChatRevision|undefined{
  if(!document.id||!document.version)return;
  const match=question.match(/\bremplac(?:e|er|ez)\s+[«"“]([^»"”]+)[»"”]\s+par\s+[«"“]([^»"”]+)[»"”]/iu);
  if(!match)return;
  const [,before,after]=match;
  const offset=document.text.indexOf(before);
  if(offset<0||offset!==document.text.lastIndexOf(before)||before===after)return;
  return {id:document.id,version:document.version,before,after};
}

const destinations:{pattern:RegExp;view:View;label:string}[]=[
  {pattern:/^(?:la )?reprise tva$/,view:'vat',label:'Reprise TVA'},
  {pattern:/^(?:les )?passations$/,view:'campaigns',label:'Passations'},
  {pattern:/^(?:les )?dossiers(?: clients)?$/,view:'clients',label:'Dossiers clients'},
  {pattern:/^(?:la )?bibliotheque(?: de fiches)?$/,view:'knowledge',label:'Bibliothèque de fiches'},
  {pattern:/^(?:les )?parametres(?: du cabinet)?$/,view:'settings',label:'Paramètres du cabinet'},
];

export function chatDestination(question:string){
  const value=normalizeGuideText(question).match(/^(?:ouvre|affiche|va dans|va sur) (.+)$/u)?.[1];
  if(value)return destinations.find(item=>item.pattern.test(value));
}

export function chatPoint(question:string){
  return question.match(/^(?:ajoute|ajouter|crée|créer)\s+un\s+point\s+à\s+clarifier\s*:\s*(.{1,500})$/iu)?.[1].trim();
}
