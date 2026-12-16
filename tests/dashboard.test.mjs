import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardModel,deadlineDay,formatDeadline} from '../src/dashboard-model.ts';
const now=new Date('2026-10-28T12:00:00Z');
function fixture(){return{user:{id:'manager',role:'manager'},clients:[{id:'a',name:'Atelier',initials:'AT'},{id:'b',name:'Autre',initials:'AU'}],cards:[],campaigns:[],points:[],tasks:[],members:[]}}
const card=(id,category='context',extras={})=>({id,client:'a',title:id,category,status:'published',author:'Camille',...extras});

test('Une fiche invalidée ne compte jamais comme validée et ne couvre aucune rubrique',()=>{const data=fixture();data.cards=[card('x','context',{invalidated:true}),card('y','cycle'),card('z','cycle')];const m=dashboardModel(data,now);assert.equal(m.valid.length,2);assert.equal(m.invalid.length,1);assert.equal(m.dossiers.find(d=>d.client.id==='a').covered,1);assert.equal(m.totalCards,3)});
test('Les six rubriques sont distinctes et un dossier vide reste à zéro',()=>{const data=fixture();data.cards=['context','cycle','specifics','controls','ongoing','handover','unknown'].map((c,i)=>card(String(i),c));const m=dashboardModel(data,now);assert.equal(m.dossiers.find(d=>d.client.id==='a').coverage,100);assert.equal(m.dossiers.find(d=>d.client.id==='b').covered,0)});
test('Les échéances du jour ne sont pas en retard et les éléments sans date sont conservés',()=>{const data=fixture();data.points=[{id:'past',client:'a',title:'Retard',status:'open',due:'2026-10-27'},{id:'today',client:'a',title:'Aujourd’hui',status:'open',due:'2026-10-28'},{id:'none',client:'a',title:'Sans date',status:'open',due:null},{id:'closed',client:'a',title:'Clos',status:'closed',due:'2026-10-01'}];const m=dashboardModel(data,now);assert.equal(m.points.length,3);assert.equal(m.queue[0].id,'point:past');assert.equal(m.queue.find(p=>p.id==='point:today').overdue,false);assert.equal(m.queue.find(p=>p.id==='point:none').overdue,false)});
test('Le repreneur ne reçoit pas de file de validation ou de brouillons via le tableau de bord',()=>{const data=fixture();data.user.role='reader';data.cards=[card('valid'),card('draft','cycle',{status:'draft'}),card('invalid','controls',{invalidated:true}),card('late','handover',{reviewDue:'2026-10-01'})];const m=dashboardModel(data,now);assert.equal(m.totalCards,2);assert.equal(m.pending.length,0);assert.equal(m.invalid.length,0);assert.equal(m.queue.length,0)});
test('Les dossiers hors du périmètre reçu ne sont pas agrégés, les actions terminées non plus',()=>{const data=fixture();data.cards=[card('hidden','context',{client:'hidden'})];data.tasks=[{id:'todo',client:'a',title:'À faire',done:false,ownerId:'u'},{id:'done',client:'a',title:'Fait',done:true},{id:'hidden',client:'hidden',title:'Privé',done:false}];const m=dashboardModel(data,now);assert.equal(m.totalCards,0);assert.equal(m.tasks.length,1);assert.equal(m.queue.length,1)});
test('Les campagnes closes sont exclues et les dates actives sont triées sans mutation',()=>{const data=fixture();data.campaigns=[{id:'late',due:'2026-12-01',status:'collecte'},{id:'first',due:'2026-10-27',status:'revue'},{id:'closed',due:'2026-10-01',status:'clôturée'}];const before=JSON.stringify(data);const m=dashboardModel(data,now);assert.deepEqual(m.upcoming.map(c=>c.id),['first','late']);assert.equal(m.upcoming[0].overdue,true);assert.equal(JSON.stringify(data),before)});
test('Les décomptes vides ne produisent aucune progression artificielle',()=>{const m=dashboardModel(fixture(),now);assert.equal(m.totalCards,0);assert.equal(m.queue.length,0);assert.ok(m.dossiers.every(d=>d.coverage===0))});

test('Les actions de reprise gardent leur échéance et les retards remontent',()=>{
 const data=fixture();data.members=[{id:'u',name:'Camille'}];
 const task=(id,due,extras={})=>({id,client:'a',title:id,done:false,ownerId:'u',due,...extras});
 data.tasks=[task('late','2026-10-28'),task('today','2026-10-29'),task('future','2026-11-02'),task('undated',null),task('invalid','2026-02-31'),task('private','2026-10-01',{client:'hidden'}),task('done','2026-10-01',{done:true})];
 const q=dashboardModel(data,new Date('2026-10-28T23:01:00Z')).queue;
 assert.equal(q[0].id,'task:late');
 assert.equal(q[0].due,'2026-10-28');
 assert.equal(q[0].owner,'Camille');
 assert.equal(q[0].overdue,true);
 assert.equal(q.find(x=>x.id==='task:today').overdue,false);
 assert.equal(q.find(x=>x.id==='task:future').due,'2026-11-02');
 assert.equal(q.find(x=>x.id==='task:undated').due,null);
 assert.equal(q.find(x=>x.id==='task:invalid').due,null);
 assert.equal(q.length,5);
});
test('Un jour d’échéance reste stable quel que soit le fuseau du navigateur',()=>{
 assert.equal(deadlineDay('2026-11-05T00:00:00Z'),'2026-11-05');
 assert.equal(deadlineDay('2026-11-05xxx'),null);
 assert.match(formatDeadline('2026-11-05'),/^5 nov/);
});
