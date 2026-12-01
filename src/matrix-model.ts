import type {State} from './types.ts';
import {matrixCellStatus} from './matrix-review.ts';
export type Row={id:string;clientId:string;kind:'client'|'source'|'card'};
export type Column={id:string;question:string;label?:string;type?:'text'|'person'|'date'|'list'|'action'};
export type Proof={id:string;kind:'source'|'card';version:number;name:string;quote:string};
export type DocumentRef=Omit<Proof,'quote'>&{text:string};
export type Result={updatedBy?:string;updatedAt?:string;answer:string;evidence:Proof[];error?:string;engine:'documentary'|'ai';items?:string[];conflict?:boolean;reviewed?:boolean;reviewedAt?:string;reviewedBy?:string;stale?:boolean};
export type Config={authorId?:string;shared?:boolean;id?:string;version?:number;name:string;rows:Row[];columns:Column[];results?:Record<string,Result>};
export const rowKey=(row:Row)=>row.kind+':'+row.id;
export const cellKey=(row:Row,col:Column)=>rowKey(row)+':'+col.id;
export const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const templates:{name:string;description:string;columns:Omit<Column,'id'>[]}[]=[
 {name:'Reprise du portefeuille',description:'Contacts, collecte et prochaines étapes.',columns:[{label:'Contact',question:'Qui suit ce dossier ?',type:'person'},{label:'Échéance',question:'Quelle est la date de collecte ?',type:'date'},{label:'Pièces manquantes',question:'Quelles pièces manquent ?',type:'list'},{label:'Prochaine action',question:'Quelle est la prochaine action ?',type:'action'}]},
 {name:'Reprise TVA',description:'Préparer les déclarations et vérifier les pièces.',columns:[{label:'Échéance TVA',question:'Quelle est la date limite de déclaration TVA ?',type:'date'},{label:'Pièces attendues',question:'Quelles pièces ou factures sont explicitement manquantes ou attendues ?',type:'list'},{label:'Contrôles',question:'Quels contrôles de TVA doivent être effectués ?',type:'action'},{label:'Responsable',question:'Qui est le responsable du dossier ?',type:'person'}]},
 {name:'Collecte documentaire',description:'Localiser les pièces et préparer les relances.',columns:[{label:'Emplacement',question:'Où trouver les pièces et justificatifs ?',type:'text'},{label:'Date de collecte',question:'Quelle est la date de collecte ?',type:'date'},{label:'Contact',question:'Qui relancer ?',type:'person'},{label:'Pièces manquantes',question:'Quelles pièces manquent ?',type:'list'}]},
 {name:'Contrôle de dossier',description:'Contrôles, exceptions et points ouverts.',columns:[{label:'Contrôles',question:'Quels contrôles effectuer ?',type:'action'},{label:'Exceptions',question:'Quelles exceptions vérifier ?',type:'list'},{label:'Points ouverts',question:'Quels points restent ouverts ?',type:'list'},{label:'Responsable',question:'Qui est le responsable du dossier ?',type:'person'}]},
 {name:'Clôture annuelle',description:'Calendrier, justificatifs et travaux restants.',columns:[{label:'Clôture',question:'Quelle est la date de clôture de l’exercice ?',type:'date'},{label:'Justificatifs',question:'Quels justificatifs sont manquants ou attendus pour la clôture ?',type:'list'},{label:'Travaux restants',question:'Quels travaux de clôture restent à effectuer ?',type:'action'},{label:'Particularités',question:'Quelles particularités du dossier faut-il prendre en compte ?',type:'text'}]},
];
export function newColumns(columns:Omit<Column,'id'>[]):Column[]{return columns.map(c=>({...c,id:crypto.randomUUID()}))}
export function resultLabel(status:ReturnType<typeof matrixCellStatus>){return {empty:'Non analysé',pending:'À vérifier',verified:'Vérifié',stale:'À actualiser',unproven:'Sans preuve',error:'Erreur'}[status]}
export function accessibleRow(row:Row,data:State){if(!data.clients.some(c=>c.id===row.clientId))return false;if(row.kind==='client')return row.id===row.clientId;
 if(row.kind==='card')return data.cards.some(c=>c.id===row.id&&c.client===row.clientId&&c.status==='published'&&!c.invalidated);
 return data.sources.some(s=>s.id===row.id&&s.client===row.clientId&&!s.deleted)&&(data.user.role!=='reader'||data.cards.some(c=>c.client===row.clientId&&c.status==='published'&&!c.invalidated&&c.sourceIds.includes(row.id)));
}
export function cleanMatrixResults(config:Config,results:Record<string,Result>,data:State){return Object.fromEntries(config.rows.filter(row=>accessibleRow(row,data)).flatMap(row=>config.columns.flatMap(col=>{
 const key=cellKey(row,col),result=results[key];if(!result)return [];
 const status=matrixCellStatus(row,result,data);
 if(status==='stale')return [[key,{answer:'À actualiser',evidence:[],engine:result.engine,stale:true}]];
 if(result.error)return [];
 return [[key,{...result,evidence:result.evidence.map(({id,kind,version,name,quote})=>({id,kind,version,name,quote}))}]];
}))) as Record<string,Result>}
export function needsAnalysis(status:ReturnType<typeof matrixCellStatus>){return ['empty','stale','error','unproven'].includes(status)}
