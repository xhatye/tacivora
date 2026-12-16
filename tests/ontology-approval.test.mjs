import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {mkdtemp,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

async function loadComponent(){
 const directory=await mkdtemp(resolve('.ontology-approval-test-'));
 try{
  const output=resolve(directory,'component.mjs');
  await build({
   entryPoints:['src/OntologyPlan.tsx'],outfile:output,bundle:true,platform:'node',format:'esm',
   jsx:'automatic',external:['react','react/jsx-runtime'],loader:{'.css':'empty'},
   plugins:[{name:'offline',setup(builder){
    builder.onResolve({filter:/^\.\/api$/},()=>({path:'api',namespace:'offline'}));
    builder.onLoad({filter:/.*/,namespace:'offline'},()=>({contents:"export function api(){throw Error('Unexpected API call')}"}));
   }}],
  });
  return await import(pathToFileURL(output).href);
 }finally{
  await rm(directory,{recursive:true,force:true});
 }
}
const {default:OntologyPlan,HandoverReview}=await loadComponent();

const change={
 type:'update_handover_plan',clientId:'a',campaignId:'winter',ownerId:'lou',
 content:'Vérifier le mandat',due:'2027-01-02',blocker:'Signature attendue',evidence:[],
};
const plan={client:'a',campaignId:'winter',ownerId:'alex',nextAction:'Relancer la banque',due:'2026-12-18',blocker:'RIB manquant'};
const state={
 clients:[{id:'a',name:'Atelier'},{id:'b',name:'Maison'}],
 campaigns:[{id:'winter',name:'TVA décembre',clientIds:['a','b']},{id:'fall',name:'TVA novembre',clientIds:['a']}],
 handoverPlans:[
  {...plan,client:'b',blocker:'Ne pas afficher : Maison'},
  {...plan,campaignId:'fall',blocker:'Ne pas afficher : novembre'},plan,
 ],
 members:[{id:'alex',name:'Alex'},{id:'lou',name:'Lou',access:['a']}],sources:[],tasks:[],points:[],
};
function review(actions=[change],data=state,compare=true){
 const index=actions.findIndex(action=>action.type==='update_handover_plan');
 return renderToStaticMarkup(createElement(HandoverReview,{action:actions[index],previous:actions.slice(0,index),data,compare}));
}
function render(actions=[change],data=state){
 const result={runId:'example',questions:[],references:[],actions};
 return renderToStaticMarkup(createElement(OntologyPlan,{data,result,mutate:()=>assert.fail('No write on render')}));
}

test('the plan identifies the exact dossier and handover and compares the four changes',()=>{
 const html=review();
 for(const label of ['Atelier','Passation : TVA décembre','Actuel : Relancer la banque','Proposé : Vérifier le mandat',
  'Actuel : Alex','Proposé : Lou','Actuel : 18/12/2026','Proposé : 02/01/2027','Actuel : RIB manquant',
  'Proposé : Signature attendue'])assert.ok(html.includes(label),label);
 assert.doesNotMatch(html,/Ne pas afficher|winter|fall/);
});

test('unchanged values appear once and explicit removals are visible, without inventing defaults',()=>{
 const unchanged=review([{...change,ownerId:'alex',due:plan.due,blocker:plan.blocker}]);
 assert.equal((unchanged.match(/Actuel :/g)??[]).length,1);
 assert.equal((unchanged.match(/18\/12\/2026/g)??[]).length,1);
 const cleared=review([{...change,due:null,blocker:''}]);
 assert.match(cleared,/Proposé : Aucune</);
 assert.match(cleared,/Proposé : Aucun</);
});

test('a first plan never borrows another handover or client as its baseline',()=>{
 const html=review([change],{...state,handoverPlans:state.handoverPlans.slice(0,2)});
 assert.match(html,/Passation : TVA décembre/);
 assert.match(html,/Vérifier le mandat/);
 assert.doesNotMatch(html,/Actuel :|Ne pas afficher/);
});

test('missing or conflicting scope cannot resolve to an unrelated client, plan or member',()=>{
 for(const data of [
  {...state,clients:state.clients.slice(1)},
  {...state,campaigns:[{id:'winter',name:'Autre dossier',clientIds:['b']}]},
  {...state,handoverPlans:[...state.handoverPlans,{...plan,blocker:'Collision'}]},
 ]){
  const html=review([change],data);
  assert.match(html,/Passation indisponible/);
  assert.doesNotMatch(html,/Autre dossier|Collision|RIB manquant|Signature attendue|winter/);
 }
 assert.match(review([{...change,campaignId:undefined}]),/Passation indisponible/);
 const hiddenOwner=review([change],{...state,members:[{id:'lou',name:'Inaccessible',access:['b']}]});
 assert.match(hiddenOwner,/Membre indisponible/);
 assert.doesNotMatch(hiddenOwner,/Inaccessible/);
});

test('a new handover uses only its unique earlier preparation for the same dossier',()=>{
 const fresh={...change,campaignId:'@new'};
 const prepare={type:'prepare_handover',title:'Reprise de janvier',clientIds:['a'],clientId:'a',evidence:[]};
 const html=review([prepare,fresh]);
 assert.match(html,/Nouvelle passation : Reprise de janvier/);
 assert.doesNotMatch(html,/Actuel :|RIB manquant|@new/);
 for(const actions of [[fresh,prepare],[prepare,prepare,fresh],[{...prepare,clientIds:['b']},fresh],[{...prepare,clientIds:['a','unknown']},fresh]]){
  assert.match(review(actions),/Passation indisponible/);
 }
});

test('replayed and unverified runs never present today’s values as historical changes',()=>{
 for(const html of [review([change],state,false),render()]){
  assert.doesNotMatch(html,/Actuel :|Proposé :|RIB manquant|Relancer la banque/);
  assert.match(html,/Passation : TVA décembre/);
  assert.match(html,/Signature attendue/);
 }
 assert.match(render(),/Enregistrer la modification/);
});

test('evidence remains expandable and other action types keep their normal preview',()=>{
 const html=render([{...change,content:'<b>Proposition</b>',evidence:[{id:'r',quote:'Mandat à conserver'}]},
  {type:'create_task',clientId:'a',ownerId:'alex',title:'Appeler',evidence:[]}]);
 assert.match(html,/&lt;b&gt;Proposition&lt;\/b&gt;/);
 assert.match(html,/<summary>Sources<\/summary>.*Mandat à conserver/);
 assert.match(html,/Créer une action/);
 assert.match(html,/Responsable : Alex/);
 assert.match(html,/Enregistrer les 2 modifications/);
});
