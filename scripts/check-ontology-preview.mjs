import {writeFile,mkdir} from 'node:fs/promises';
await mkdir('artifacts/ontology-release/live-qa',{recursive:true});
const base='https://otsaxjkftuqkphcbjnlu.supabase.co/functions/v1/tacivora-ontology-preview/api/public/demo-ontology-chat?forceFunctionRegion=eu-west-3';
for(const[caseName,question]of[['greeting','Bonjour, à quoi sers-tu ?'],['retirement','Camille Moreau part à la retraite. Prépare la passation du dossier Atelier Lumière à Thomas Bernard avec deux actions d’organisation, sans date inventée.']]){
 const at=Date.now(),r=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://www.tacivora.com'},body:JSON.stringify({persona:'user-lea',question,scope:'@cabinet',history:[],uploads:[],context:[]}),signal:AbortSignal.timeout(60000)});
 const body=await r.json();await writeFile('artifacts/ontology-release/live-qa/'+caseName+'.json',JSON.stringify({status:r.status,duration:Date.now()-at,body},null,2));console.log(JSON.stringify({caseName,status:r.status,duration:Date.now()-at,body}));
}
