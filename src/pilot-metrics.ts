export type PilotReview = {
 scenario:'departure'|'absence'|'portfolio'; start:string; end:string;
 questions:number|null; beforeMinutes:number|null; afterMinutes:number|null; preparationMinutes:number|null;
 answered:number|null; correctSources:number|null; decision:'pending'|'continue'|'adjust'|'stop'; blockers:string;
 beforeFollowups:number|null; afterFollowups:number|null;
};
export const emptyPilot: PilotReview = {scenario:'departure',start:'',end:'',questions:null,beforeMinutes:null,afterMinutes:null,preparationMinutes:null,answered:null,correctSources:null,beforeFollowups:null,afterFollowups:null,decision:'pending',blockers:''};
export function validatePilot(input:unknown):PilotReview {
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Bilan invalide.');
 const value=input as Record<string,unknown>;
 const result={...emptyPilot};
 if(!['departure','absence','portfolio'].includes(String(value.scenario)))throw new Error('Choisissez une situation.');
 result.scenario=value.scenario as PilotReview['scenario'];
 if(!['pending','continue','adjust','stop'].includes(String(value.decision)))throw new Error('Décision invalide.');
 result.decision=value.decision as PilotReview['decision'];
 for(const key of ['start','end'] as const){
  const date=value[key];
  if(typeof date!=='string'||(date!==''&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)))throw new Error('Date invalide.');
  result[key]=date;
 }
 if(result.start&&result.end&&result.end<result.start)throw new Error('La fin doit suivre le début de l’essai.');
 for(const key of ['questions','beforeMinutes','afterMinutes','preparationMinutes','answered','correctSources'] as const){
  const n=value[key];const count=['questions','answered','correctSources'].includes(key);
  if(n!==null&&(typeof n!=='number'||!Number.isFinite(n)||n<0||n>(count?100:100000)||(count&&!Number.isInteger(n))))throw new Error('Mesure invalide : '+key+'.');
  result[key]=n as number|null;
 }
 if(result.questions===null&&(result.answered!==null||result.correctSources!==null))throw new Error('Indiquez le nombre de questions testées.');
 if(result.questions!==null&&((result.answered??0)>result.questions||(result.correctSources??0)>result.questions))throw new Error('Les résultats ne peuvent pas dépasser le nombre de questions.');
 if(result.correctSources!==null&&(result.answered===null||result.correctSources>result.answered))throw new Error('Les sources correctes doivent correspondre à des réponses obtenues.');
 for(const key of ['beforeFollowups','afterFollowups'] as const){
  const count=value[key]??null;
  if(count!==null&&(typeof count!=='number'||!Number.isInteger(count)||count<0||count>100))throw new Error('Indiquez un nombre de demandes de complément entre 0 et 100.');
  result[key]=count as number|null;
 }
 if(typeof value.blockers!=='string'||value.blockers.length>1000)throw new Error('Limitez les observations à 1 000 caractères.');
 result.blockers=value.blockers.trim();return result;
}
export function pilotTotals(review:PilotReview){
 try{validatePilot(review)}catch{return {netMinutes:null,sourceRate:null}}
 const complete=review.questions!==null&&review.questions>0&&review.beforeMinutes!==null&&review.afterMinutes!==null&&review.preparationMinutes!==null;
 return {netMinutes:complete?review.beforeMinutes!-review.afterMinutes!-review.preparationMinutes!:null,
  sourceRate:review.questions&&review.correctSources!==null?Math.round(100*review.correctSources/review.questions):null};
}
