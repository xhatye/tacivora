import test from 'node:test';
import assert from 'node:assert/strict';
import {activationSteps} from '../server/generated/activation-model.mjs';
const data=()=>({user:{id:'author'},clients:[{id:'a'},{id:'b'}],cards:[],sources:[],interviews:[],members:[{id:'author',role:'admin'}],questions:[]});
test('démarrage : les données d’un autre dossier ne complètent pas la passation suivie',()=>{
 const d=data();d.sources=[{client:'b'}];d.cards=[{id:'c',client:'b',status:'published',version:1}];d.members.push({id:'colleague',role:'reader',access:['b']});assert.deepEqual(activationSteps(d,'a').map(s=>s.done),[true,false,false,false,false,false]);
});
test('démarrage : une publication seule ne signifie pas que le collègue a obtenu une réponse',()=>{
 const d=data();d.sources=[{client:'a'}];d.cards=[{id:'c',client:'a',status:'published',version:2}];d.members.push({id:'colleague',role:'reader',access:['a']});assert.equal(activationSteps(d,'a')[5].done,false);
 d.questions=[{client:'a',authorId:'author',status:'answered',citations:[{cardId:'c',version:2}]}];assert.equal(activationSteps(d,'a')[5].done,false);
 d.questions[0].authorId='colleague';d.questions[0].citations[0].version=1;assert.equal(activationSteps(d,'a')[5].done,false);
 d.questions[0].citations[0].version=2;assert(activationSteps(d,'a').every(s=>s.done));d.cards[0].invalidated=true;assert.equal(activationSteps(d,'a')[5].done,false);
});
