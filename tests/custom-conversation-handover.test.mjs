import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {HandoverService} from '../server/generated/handover-service.mjs';
import {
  CUSTOM_HANDOVER_ANSWER_LIMIT,CUSTOM_HANDOVER_QUESTION_LIMIT,MAX_CUSTOM_HANDOVER_QUESTIONS,
  conversationHandoverDraftText,projectConversationHandoverCards,saveConversationHandoverDraft,
  validateCustomHandoverQuestion,
} from '../shared/conversation-handover.mjs';

const seed=JSON.parse(readFileSync(new URL('../src/demo-seed.json',import.meta.url),'utf8'));
const clientId='client-atelier';
const tenant='demo-conseil';
const actor=id=>structuredClone(seed.users.find(user=>user.id===id));
const source=seed.sources.find(s=>s.client===clientId&&s.status==='ready'&&!s.deleted&&s.text.length>20);
const proof={kind:'source',id:source.id,version:source.version,quote:source.text.slice(0,40).trim()};
const custom=(question='Qui appelle Julie ?',answer='  Léa appelle Julie vendredi.\nElle vérifie ensuite les pièces.  ')=>({kind:'custom-question',question,answer});
const yes={allowCustomQuestions:true};
const payload=(items=[custom()])=>({confirmed:true,captureId:crypto.randomUUID(),items,missingFields:['deadline']});
function fixture(){
  const records=structuredClone(seed),writes=[];
  const store={
    list:async(kind,owner)=>(records[kind]??[]).filter(row=>row.tenant===owner),
    get:async(id,kind,owner)=>(records[kind]??[]).find(row=>row.id===id&&row.tenant===owner)??null,
    put(kind,owner,client,fields){
      const rec={id:crypto.randomUUID(),tenant:owner,client,version:1,...fields};
      (records[kind]??=[]).push(rec);writes.push({op:'put',kind,id:rec.id});return rec;
    },
    update(row,version,fields){
      assert.equal(version,row.version);writes.push({op:'update',id:row.id});
      return Object.assign(row,fields,{version:version+1});
    },
    audit(_user,event){writes.push({op:'audit',event});},
  };
  const save=(body,options,user=actor('user-lea'),client=clientId)=>
    saveConversationHandoverDraft(store,user,new HandoverService(store,user),client,body,options);
  return {records,writes,save};
}

test('pure validation and formatting preserve question and response as distinct unverified text',()=>{
  assert.deepEqual([MAX_CUSTOM_HANDOVER_QUESTIONS,CUSTOM_HANDOVER_QUESTION_LIMIT,CUSTOM_HANDOVER_ANSWER_LIMIT],[3,160,400]);
  const item=Object.freeze(custom('  Sécurité   et échéance ?  '));
  const parsed=validateCustomHandoverQuestion(item);
  assert.deepEqual(parsed,{kind:'custom-question',question:'Sécurité   et échéance ?',
    answer:'Léa appelle Julie vendredi.\nElle vérifie ensuite les pièces.'});
  const view=conversationHandoverDraftText([parsed]);
  assert.ok(view.includes('Question ajoutée : « Sécurité   et échéance ? »\nRéponse du collègue (non vérifiée) :'));
  assert.ok(view.includes('Léa appelle Julie vendredi.\nElle vérifie ensuite les pièces.'));
  assert.doesNotMatch(view,/Procédure ·|Échéance ·|Responsable ·|Extrait du document/);
  assert.equal(item.question,'  Sécurité   et échéance ?  ');
});

test('custom save is off without an exact trusted opt-in; a body cannot opt itself in',async()=>{
  const f=fixture(),body=payload();
  for(const options of [undefined,{},null,{allowCustomQuestions:false},{allowCustomQuestions:'true'}])
    await assert.rejects(f.save(body,options),{status:403});
  await assert.rejects(f.save({...body,allowCustomQuestions:true}),{status:400});
  await assert.rejects(f.save({...body,confirmed:false},yes),{status:400});
  assert.deepEqual(f.writes,[]);
  // The R13 non-custom path did not silently become conditional.
  const {draft}=await f.save(payload([{kind:'conversation',topic:'workflow',quote:'Relancer les deux pièces.'}]));
  assert.equal(draft.status,'draft');
});

test('full four speech + three custom + one proof saves one draft and does not create assignments or publish',async()=>{
  const f=fixture();
  const before=structuredClone({campaigns:f.records.campaigns,tasks:f.records.tasks,points:f.records.points,interviews:f.records.interviews});
  const four=['workflow','owner','deadline','blocker'].map(topic=>({kind:'conversation',topic,quote:'Contexte de '+topic}));
  const items=[...four,custom(),custom('Quel outil ?', 'Le dossier partagé.'),custom('Un cas rare ?', 'Vérifier le libellé original.'),proof];
  const body=payload(items),{draft}=await f.save(body,yes);
  assert.deepEqual(Object.keys(draft),['id','version','title','status']);
  const saved=f.records.cards.find(c=>c.id===draft.id);
  assert.equal(saved.category,'handover');
  assert.equal(saved.status,'draft');
  assert.equal(saved.engine,'human');
  assert.equal(saved.generated,false);
  assert.equal(saved.publishedAt,undefined);
  assert.equal(saved.content.match(/Question ajoutée :/g).length,3);
  assert.equal(saved.content.match(/Réponse du collègue \(non vérifiée\) :/g).length,3);
  assert.ok(saved.content.includes('Question ajoutée : « Qui appelle Julie ? »'));
  assert.ok(saved.content.includes('« Léa appelle Julie vendredi.\nElle vérifie ensuite les pièces. »'));
  assert.ok(saved.content.includes('Responsable · Déclaration du collègue, non vérifiée'));
  assert.ok(!saved.content.includes(proof.quote));
  assert.equal(f.writes.filter(w=>w.op==='put'&&w.kind==='cards').length,1);
  assert.equal(f.writes.filter(w=>w.op==='put'&&w.kind==='sources').length,1);
  assert.deepEqual({campaigns:f.records.campaigns,tasks:f.records.tasks,points:f.records.points,interviews:f.records.interviews},before);
  const view=projectConversationHandoverCards(f.records.cards,f.records.sources,actor('user-lea')).find(c=>c.id===saved.id);
  assert.equal(view.conversationHandoverDraft,true);assert.deepEqual(view.evidence,[proof]);
  assert.ok(!Object.hasOwn(view,'handoverIntakeHash'));
  const count=f.writes.length;
  assert.deepEqual(await f.save(body,yes),{draft});
  assert.equal(f.writes.length,count);
  for(const altered of [
    custom('Est-ce à Léa ?',items[4].answer),custom(items[4].question,'Une autre réponse.'),
  ]){
    const changed=[...items];changed[4]=altered;
    await assert.rejects(f.save({...body,items:changed},yes),{status:409});
  }
  assert.equal(f.writes.length,count);
});

test('malformed, duplicate, oversize and disguised proof categories all fail before writes',async()=>{
  const f=fixture();
  const invalid=[
    custom('','Réponse'),
    custom('  ','Réponse'),
    custom('x'.repeat(161),'Réponse'),
    custom('Question ?', 'a'.repeat(401)),
    custom('Question ?', '  '),
    custom('Question\nInventée','Réponse'),
    custom('Question\u2028Inventée','Réponse'),
    custom('Question ?', 'Réponse\0cachée'),
    {...custom(),topic:'owner'},
    {...custom(),quote:'Exporter cette citation.'},
    {...custom(),id:'proof-source',version:1},
    {...custom(),customId:'browser-only'},
    {kind:'conversation',topic:'custom',quote:'Ne jamais reclasser.'},
  ];
  for(const item of invalid)await assert.rejects(f.save(payload([item]),yes),{status:400});
  assert.equal(validateCustomHandoverQuestion(Object.assign(Object.create({question:'question'}),{kind:'custom-question',answer:'answer'})),null);
  const cases=[
    [custom('Quel responsable ?'),custom('QUEL RESPONSABLE ?')],
    [custom('Échéance ?'),custom('E\u0301chéance ?')],
    ['Q1','Q2','Q3','Q4'].map(q=>custom(q,'Réponse')),
    Array.from({length:9},(_,i)=>({kind:'conversation',quote:'Réponse '+i})),
  ];
  for(const items of cases)await assert.rejects(f.save(payload(items),yes),{status:400});
  assert.deepEqual(f.writes,[]);
});

test('trusted opt-in still cannot bypass roles, dossier access or current evidence checking',async()=>{
  const f=fixture();
  await assert.rejects(f.save(payload(),yes,actor('user-thomas')),{status:403});
  await assert.rejects(f.save(payload(),yes,{...actor('user-lea'),active:false}),{status:403});
  await assert.rejects(f.save(payload(),yes,{...actor('user-camille'),access:['client-maison']}),{status:404});
  await assert.rejects(f.save(payload([custom(),{...proof,version:proof.version+1}]),yes),{status:409});
  await assert.rejects(f.save(payload([custom(),{...proof,quote:'Citation inventée qui ne figure dans aucun document.'}]),yes),{status:409});
  assert.deepEqual(f.writes,[]);
});
