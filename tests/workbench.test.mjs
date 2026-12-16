import test from 'node:test';
import assert from 'node:assert/strict';
import {portfolioRows,vatPlanActivity,workbenchCounts} from '../src/workbench-model.ts';
const fixture=()=>({clients:[{id:'a',name:'Atelier Lumière',reference:'AL-01'},{id:'b',name:'Maison Rivage',reference:'MR-02'},{id:'c',name:'Studio Boréal',reference:'SB-03'}],cards:[{client:'a',status:'published'},{client:'b',status:'published',invalidated:true},{client:'c',status:'review'},{client:'a',status:'archived'}],handoverQuestions:[{client:'a',status:'open'},{client:'a',status:'closed'}],handoverPlans:[{client:'a',campaignId:'p',ownerId:'reader',nextAction:'Contacter Julie',due:'2026-12-01',blocker:''},{client:'b',campaignId:'p',ownerId:'manager',nextAction:'Vérifier les pièces',due:'2026-11-20',blocker:'Attente de confirmation'}]});
const campaign={id:'p',clientIds:['a','b','c','hidden'],due:'2026-12-15'};
test('explorateur : recherche avec accents, filtres combinés et ordre des échéances',()=>{const d=fixture();assert.deepEqual(portfolioRows(d,campaign).map(r=>r.client.id),['b','a','c']);assert.deepEqual(portfolioRows(d,campaign,{query:'lumiere',owner:'reader'}).map(r=>r.client.id),['a']);assert.equal(portfolioRows(d,campaign,{query:'lumiere',owner:'manager'}).length,0);assert.deepEqual(portfolioRows(d,campaign,{filter:'blocked'}).map(r=>r.client.id),['b']);assert.deepEqual(portfolioRows(d,campaign,{owner:'unassigned'}).map(r=>r.client.id),['c']);assert.deepEqual(portfolioRows(d,campaign,{sort:'name'}).map(r=>r.client.id),['a','b','c']);assert.equal(portfolioRows(d,campaign,{query:'hidden'}).length,0)});
test('compteurs : une fiche invalidée ne compte pas parmi les consignes validées',()=>{assert.deepEqual(workbenchCounts(fixture()),{clients:3,published:1,review:2,questions:1});assert.deepEqual(workbenchCounts({clients:[],cards:[]}),{clients:0,published:0,review:0,questions:0})});

test('compteurs : aucune fiche ou question d’un dossier hors périmètre',()=>{const d=fixture();d.cards.push({client:'hidden',status:'published'});d.handoverQuestions.push({client:'hidden',status:'open'});assert.deepEqual(workbenchCounts(d),{clients:3,published:1,review:2,questions:1})});

test('questions : le compteur suit les questions qui demandent une action au membre',()=>{const d=fixture();d.user={id:'me',role:'manager'};d.handoverQuestions=[{client:'a',authorId:'other',status:'answered'},{client:'a',authorId:'other',status:'open'},{client:'a',authorId:'me',status:'answered'},{client:'hidden',authorId:'me',status:'open'},{client:'a',authorId:'me',status:'closed'}];assert.equal(workbenchCounts(d).questions,2);d.user.role='reader';assert.equal(workbenchCounts(d).questions,1)});

test('TVA : une même entreprise dans deux passations conserve ses actions et remplacements distincts', () => {
  const plan = {id:'plan-a', client:'client', campaignId:'a'};
  const task = {client:'client', ownerId:'me'};
  const cover = {client:'client', campaignId:'a', planId:'plan-a'};
  const data = {
    user:{id:'me'},
    tasks:[task, {...task, campaignId:'a'}, {...task, campaignId:'b'}, {...task, ownerId:'other'}, {...task, client:'other'}],
    vatCovers:[cover, {...cover, campaignId:'b', planId:'plan-b'}, {...cover, client:'other'}, {...cover, planId:'other'}],
  };
  assert.deepEqual(vatPlanActivity(data, plan), {tasks:data.tasks.slice(0,2), covers:[cover]});
  assert.deepEqual(vatPlanActivity(data, {...plan,id:'plan-b',campaignId:'b'}), {
    tasks:[task,data.tasks[2]], covers:[data.vatCovers[1]],
  });
  assert.deepEqual(vatPlanActivity(data, undefined), {tasks:[], covers:[]});
});
