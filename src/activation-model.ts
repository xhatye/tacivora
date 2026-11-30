import type {State} from './types';
export function activationSteps(data:State,clientId=data.clients[0]?.id){
 const cards=data.cards.filter(c=>c.client===clientId),published=cards.filter(c=>c.status==='published'&&!c.invalidated);
 return [
  {label:'Créer le dossier',done:!!clientId},
  {label:'Recueillir une explication',done:data.interviews.some(i=>i.client===clientId&&Object.values(i.answers).some(a=>a.trim().length>=30))||data.sources.some(s=>s.client===clientId&&!s.deleted)},
  {label:'Préparer une fiche',done:cards.length>0},
  {label:'Faire rejoindre un collègue',done:data.members.some(m=>m.id!==data.user.id&&(m.role==='admin'||m.access?.includes(clientId)))},
  {label:'Faire valider une fiche',done:published.length>0},
  {label:'Obtenir une réponse sourcée à plusieurs',done:data.questions.some(q=>q.client===clientId&&q.authorId!==data.user.id&&['answered','partial'].includes(q.status)&&q.citations.some(c=>published.some(p=>p.id===c.cardId&&p.version===c.version)))}
 ];
}
