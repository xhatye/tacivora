export const MATRIX_TYPES=['text','person','date','list','action'];
export function compactMatrixValue(answer,type='text'){
 const clean=String(answer).replace(/\[source:\d+\]/g,'').replace(/^\s*[-*•]\s*/gm,'').trim();
 if(!clean||/^(Aucun passage|Aucun document)/i.test(clean))return {answer:'Non trouvé',items:[],conflict:false};
 if(type==='date'){
  const dates=[...new Set((clean.match(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4}|\d{1,2}\s+(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)(?:\s+\d{4})?)\b/gi)||[]).map(v=>v.toLowerCase().replace(/\s+/g,' ')))];
  return {answer:dates.length?dates.join(' / '):'Date non précisée',items:dates,conflict:dates.length>1};
 }
 if(type==='list'||type==='action'){const items=[...new Set(clean.split(/\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ý])/).map(v=>v.trim()).filter(Boolean))].slice(0,5).map(v=>v.length>220?v.slice(0,217)+'…':v);return {answer:items.join('\n'),items,conflict:false};}
 if(type==='person'){
  const name='[A-ZÀ-Ý][a-zà-ÿ]+(?:[-’\u0027][A-Za-zÀ-ÿ]+)?(?: [A-ZÀ-Ý][a-zà-ÿ]+){0,2}';
  const patterns=[new RegExp('(?:[Cc]ontact|[Rr]esponsable|[Ii]nterlocuteur|[Ii]nterlocutrice|[Rr]éférent)(?: principal|e| du dossier)?\\s*(?::|est)\\s*('+name+')','u'),new RegExp('('+name+')\\s+(?:est (?:(?:le|la) contact|l[’\u0027]interlocut(?:eur|rice)|(?:le|la) responsable)|suit (?:la collecte|ce dossier|le dossier)|prend le relais)','u')];
  const match=patterns.map(p=>clean.match(p)?.[1]).find(Boolean);
  if(match)return {answer:match,items:[match],conflict:false};
  if(new RegExp('^'+name+'[.!]?$','u').test(clean))return {answer:clean.replace(/[.!]$/,''),items:[],conflict:false};
  return {answer:'Contact à préciser',items:[],conflict:false};
 }
 const value=clean.length>260?clean.slice(0,257)+'…':clean;return {answer:value,items:[],conflict:false};
}
export function matrixPrompt(column){const formats={text:'une synthèse de deux phrases maximum',person:'uniquement le nom de la personne, sinon « Contact à préciser »',date:'uniquement la date exacte indiquée dans les documents ; si plusieurs dates divergent, cite chacune sans en choisir une',list:'une liste de cinq éléments maximum',action:'une liste de cinq actions concrètes maximum'};return column.question+'\nFormat attendu : '+(formats[column.type]||formats.text)+'. N’invente aucune information et garde les citations.';}
