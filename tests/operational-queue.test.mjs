import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardModel} from '../src/dashboard-model.ts';
import {filterWork,operationalQueue} from '../src/operational-queue.ts';

const now=new Date('2026-12-13T23:15:00Z');
const plan={id:'one',client:'a',campaignId:'c',ownerId:'n',blocker:'Accès suspendu',due:'2026-12-14',nextAction:'Contrôler le relevé',
 vat:{completed:false,documentStatus:'expected',missingDocuments:'Facture absente',deadline:'2026-12-13'}};
function run(plans,role='manager'){
 const data={user:{id:'u',role},clients:[{id:'a',name:'Lumière'},{id:'b',name:'Autre'}],members:[{id:'n',name:'Élodie'}],
 cards:[{id:'draft',client:'a',title:'Brouillon',status:'draft',author:'Léa'}],tasks:[],points:[],
 campaigns:[{id:'c',status:'collecte',clientIds:['a']},{id:'z',status:'clôturée',clientIds:['a']}],handoverPlans:plans};
 return operationalQueue(data,dashboardModel(data,now),now);
}
test('Un blocage précède le retard TVA, selon la date à Paris',()=>{
 const rows=run([plan]);
 assert.deepEqual(rows.map(row=>row.kind),['blocker','vat','review']);
 assert.deepEqual(filterWork(rows,'late','').map(row=>row.kind),['vat']);
 assert.equal(filterWork(rows,'blocker','elodie')[0].title,'Accès suspendu');
 assert.equal(filterWork(rows,'all',' lumiere ').length,3);
 assert.equal(filterWork(rows,'all','inconnu').length,0);
});
test('Les dossiers absents et ceux hors passation ne remontent pas, même pour un responsable',()=>{
 const plans=[{...plan,client:'inaccessible'},{...plan,client:'b'},{...plan,campaignId:'z'},{...plan,campaignId:'inconnu'}];
 assert.deepEqual(run(plans).map(row=>row.kind),['review']);
 assert.equal(run(plans,'reader').length,0);
});
test('Une pièce reçue ou une TVA terminée disparaît, la prochaine action reste',()=>{
 for(const vat of [{...plan.vat,documentStatus:'received'},{...plan.vat,completed:true}]){
   const rows=run([{...plan,blocker:'',ownerId:'unknown',vat}],'reader');
   assert.deepEqual(rows.map(row=>row.kind),['plan']);
   assert.equal(rows[0].owner,'À attribuer');
 }
});
