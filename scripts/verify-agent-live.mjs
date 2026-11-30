import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';

const seed=JSON.parse(await readFile('src/demo-seed.json','utf8'));
const items=seed.cards.filter(card=>card.client==='client-atelier'&&card.status==='published'&&!card.invalidated).slice(0,4);
const endpoint='https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-api/api/public/demo-context-chat?forceFunctionRegion=eu-west-3';
const response=await fetch(endpoint,{method:'POST',headers:{Origin:'https://www.tacivora.com','Content-Type':'application/json'},
 body:JSON.stringify({persona:'user-lea',question:'Prépare la reprise du dossier Atelier Lumière avec trois tâches concrètes, en citant les consignes utiles.',plan:true,
  context:items.map(item=>({id:item.id,kind:'card',version:item.version}))}),signal:AbortSignal.timeout(45000)});
const result=await response.json();
assert.equal(response.status,200,JSON.stringify(result));assert.equal(result.engine,'ai');assert(result.tasks?.length>0);
for(const task of result.tasks){const source=items.find(item=>item.id===task.evidence.id&&item.version===task.evidence.version);assert(source);assert(source.content.includes(task.evidence.quote))}
const report={checkedAt:new Date().toISOString(),status:response.status,engine:result.engine,tasks:result.tasks.length,exactSources:true,region:response.headers.get('x-sb-edge-region')};
await mkdir('artifacts/agent-workflow-qa',{recursive:true});await writeFile('artifacts/agent-workflow-qa/live-ai.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
