import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createStore} from '../server/store.mjs';
import {localAdapter} from '../server/local-handover-store.mjs';
import {HandoverService} from '../src/handover-service.ts';
import {BLOCKS} from '../src/types.ts';

const baseline='À confirmer avec le chef de mission.';
const revised='Le contact principal est la coordinatrice.';
function fixture(hashMode){
 const tenant='test';
 const db=createStore(':memory:');
 const user={tenant,id:'writer',role:'contributor',access:['a','b'],name:'Collaboratrice fictive'};
 const service=new HandoverService(localAdapter(db),user);
 const before={client:'a',id:'ix',authorId:user.id,answers:{context:baseline,cycle:baseline}};
 const source=(id,key,{client='a',authorId=user.id,deleted=false,unknown=false}={})=>{
  const label=BLOCKS.find(block=>block.key===key).name;
  const input=before.id+key+baseline;
  const hash=hashMode==='demo'||unknown?undefined:createHash('sha256').update(hashMode==='json'?JSON.stringify(input):input).digest('hex');
  db.put('sources',tenant,client,{name:hashMode==='demo'&&!unknown?'Entretien · '+label:'Libellé historique',text:baseline,type:'interview',status:'ready',hash,authorId,deleted},id);
  db.put('cards',tenant,client,{title:label,category:key,content:baseline,status:'published',sourceIds:[id],invalidated:false},id+'-card');
 };
 db.put('clients',tenant,null,{name:'Dossier A fictif'},'a');
 db.put('clients',tenant,null,{name:'Dossier B fictif'},'b');
 return {db,tenant,before,service,source};
}
for(const mode of ['demo','cloud-raw','json']){
 test(`Entretien : seule la rubrique modifiée change malgré des réponses initiales identiques (${mode})`,async()=>{
  const {db,tenant,before,service,source}=fixture(mode);
  try{
   source('context','context');source('cycle','cycle');
   source('other-author','context',{authorId:'other'});source('other-client','context',{client:'b'});
   source('deleted','context',{deleted:true});source('ambiguous','context',{unknown:true});
   const after={...before,answers:{...before.answers,context:revised}};
   await service.syncInterview(before,after);
   assert.equal(db.get('context','sources').text,revised);
   assert.equal(db.get('context','sources').version,2);
   assert.equal(db.get('context-card','cards').status,'review');
   for(const id of ['cycle','other-author','other-client','deleted','ambiguous']){
    assert.equal(db.get(id,'sources').text,baseline,id);
    assert.equal(db.get(id,'sources').version,1,id);
    assert.equal(db.get(id+'-card','cards').status,'published',id);
   }
   assert.deepEqual(db.list('source-versions',tenant).map(row=>row.sourceId),['context']);
  }finally{db.db.close()}
 });
}
test('Entretien : les mises à jour successives conservent leur rubrique et n’ajoutent aucun historique en cas de relecture',async()=>{
 const {db,tenant,before,service,source}=fixture('demo');
 try{
  source('context','context');source('cycle','cycle');
  const first={...before,answers:{...before.answers,context:revised}};
  const next={...first,answers:{...first.answers,context:'Un contact suppléant est disponible en cas d’absence.'}};
  await service.syncInterview(before,first);await service.syncInterview(first,next);
  await service.syncInterview(first,next);
  assert.equal(db.get('context','sources').text,next.answers.context);
  assert.equal(db.get('context','sources').version,3);
  assert.equal(db.get('cycle','sources').version,1);
  assert.deepEqual(db.list('source-versions',tenant).map(row=>row.sourceId),['context','context']);
 }finally{db.db.close()}
});
