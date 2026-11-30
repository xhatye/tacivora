import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {createApp} from '../server/app.mjs';
import {createStore} from '../server/store.mjs';
import {organizeWithModel} from '../server/instruction-ai.mjs';
import {registerPublicAi} from '../server/public-ai.mjs';

const content='Vérifier les justificatifs dans la GED. Relancer Julie si une pièce manque.';
const action='Relancer Julie si une pièce manque.';

test('la capture crée une fiche à relire et sa source en une seule opération',async()=>{
 const store=createStore(':memory:');
 const app=createApp(store).listen(0,'127.0.0.1');
 await once(app,'listening');
 const base='http://127.0.0.1:'+app.address().port+'/api';
 const send=async(path,body,cookie)=>{
  const response=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
 };
 try{
  const tenant='demo-conseil',client='client-atelier',path='/clients/'+client+'/instructions';
  const admin=(await send('/demo',{persona:'user-lea'})).cookie;
  const reader=(await send('/demo',{persona:'user-thomas'})).cookie;
  const payload={content,title:'Justificatifs à vérifier',category:'controls',action,captureId:crypto.randomUUID()};
  assert.equal((await send(path,payload,reader)).status,403);
  assert.equal((await send(path,{...payload,category:'unknown'},admin)).status,400);
  const first=await Promise.all([send(path,payload,admin),send(path,payload,admin)]);
  assert.deepEqual(first.map(result=>result.status),[200,200]);
  const card=first[0].data.card;
  assert.equal(first[1].data.card.id,card.id);
  assert.equal(card.status,'draft');
  assert.equal(card.content,content);
  assert.equal(store.get(card.sourceIds[0],'sources',tenant).text,content);
  const tasks=store.list('tasks',tenant).filter(task=>task.cardId===card.id);
  assert.equal(tasks.length,1);
  assert.equal(tasks[0].title,action);
  assert.equal(tasks[0].ownerId,'user-lea');
  assert.equal((await send(path,{...payload,action:'Autre action'},admin)).status,409);
  assert.equal((await send('/cards/'+card.id+'/publish',{version:card.version,confirmed:true},admin)).status,403);

  const save=store.put.bind(store);
  const before=store.list('sources',tenant).length;
  store.put=(kind,...args)=>{
   if(kind==='tasks')throw new Error('Simulated storage error');
   return save(kind,...args);
  };
  const interrupted={...payload,captureId:crypto.randomUUID()};
  assert.equal((await send(path,interrupted,admin)).status,500);
  assert.equal(store.list('sources',tenant).length,before);
  assert(!store.list('cards',tenant).some(item=>item.captureId===interrupted.captureId));
  store.put=save;
  const withoutAction=await send(path,{...interrupted,action:undefined},admin);
  assert.equal(withoutAction.status,200);
  assert(!store.list('tasks',tenant).some(task=>task.cardId===withoutAction.data.card.id));
 }finally{
  await new Promise(resolve=>app.close(resolve));
  store.close();
 }
});

test('le classement IA conserve les catégories permises et les extraits du texte',async()=>{
 const invented=async()=>({output:{title:'Échéance fiscale du 10',category:'invented',action:'Contacter Jean demain'}});
 const result=await organizeWithModel({content},invented);
 assert.equal(result.title,'Vérifier les justificatifs dans la GED');
 assert.equal(result.category,'controls');
 assert.equal(result.action,'');
 const valid=async()=>({output:{title:'Vérifier les justificatifs',category:'handover',action}});
 const accepted=await organizeWithModel({content},valid);
 assert.equal(accepted.category,'handover');
 assert.equal(accepted.action,action);
});

test('le classement de la démo exige l’accès au dossier et une confirmation avant tout envoi',async()=>{
 const handlers=new Map();
 const attempts=[];
 registerPublicAi({get:()=>{},post:(path,handler)=>handlers.set(path,handler)},{
  available:()=>true,limited:async()=>{},
  instructionModel:async input=>{attempts.push(input);return {engine:'ai'}},
 });
 const organize=handlers.get('/api/public/demo-instruction');
 const body={content,persona:'user-lea',client:'client-atelier',fictionalConsent:true};
 const req={headers:{},socket:{}};
 const res={json:answer=>assert.equal(answer.engine,'ai')};
 await assert.rejects(organize({...req,body:{...body,fictionalConsent:false}},res),{status:400});
 await assert.rejects(organize({...req,body:{...body,client:'un-autre-cabinet'}},res),{status:404});
 await assert.rejects(organize({...req,body:{...body,content:content+' julie@example.com'}},res),{status:400});
 assert.equal(attempts.length,0);
 await organize({...req,body},res);
 assert.deepEqual(attempts,[{content}]);
});
