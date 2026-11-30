export function normalize(text){return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
export function tokens(text){const stop=new Set('avec pour dans quel quelle quels quelles comment pourquoi quand est sont des les une aux qui que ou sur mon mes son ses notre votre dossier trouver puis peux dois faut faire information informations'.split(' '));return [...new Set(normalize(text).match(/[a-z0-9]{3,}/g)||[])].filter(w=>!stop.has(w))}
export function answerFromSources(question,cards){
  const words=tokens(question);
  if(!words.length)return {status:'insufficient',answer:"Précisez votre question pour retrouver une information documentée.",citations:[],engine:'documentary'};
  const ranked=cards.filter(c=>c.status==='published'&&!c.invalidated).map(c=>{
    const title=normalize(c.title),body=normalize(c.content);
    const matches=words.filter(w=>title.includes(w)||body.includes(w));
    return {c,score:matches.reduce((s,w)=>s+(title.includes(w)?4:1),0),matches:matches.length};
  }).filter(x=>x.matches>=Math.min(2,words.length)).sort((a,b)=>b.score-a.score);
  if(!ranked.length)return {status:'insufficient',answer:"Je n'ai pas trouvé d'information validée suffisante dans ce dossier. Vous pouvez transmettre cette question à votre chef de mission.",citations:[],engine:'documentary'};
  const hit=ranked[0].c;
  return {status:hit.reviewDue&&new Date(hit.reviewDue)<new Date()?'partial':'answered',answer:hit.content,citations:[{cardId:hit.id,version:hit.version,title:hit.title,excerpt:hit.content,sourceIds:hit.sourceIds||[]}],engine:'documentary',reviewDue:hit.reviewDue};
}
