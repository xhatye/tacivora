import test from 'node:test';
import assert from 'node:assert/strict';
import {matrixCellStatus,visibleMatrixProofs} from '../src/matrix-review.ts';
const row={id:'a',clientId:'a',kind:'client'};
const ref={id:'s',kind:'source',name:'source',version:2,quote:'Un passage vérifiable'};
const result={answer:'réponse',evidence:[ref]};
const state={clients:[{id:'a'}],sources:[{id:'s',client:'a',version:2}],cards:[],user:{role:'admin'}};
test('matrix review requires accessible current source versions',()=>{
 assert.equal(matrixCellStatus(row,result,state),'pending');
 assert.equal(matrixCellStatus(row,{...result,reviewed:true},state),'verified');
 assert.equal(matrixCellStatus(row,{...result,evidence:[]},state),'unproven');
 assert.equal(matrixCellStatus(row,result,{...state,sources:[{...state.sources[0],version:3}]}),'stale');
 assert.deepEqual(visibleMatrixProofs(row,result,{...state,clients:[]}),[]);
 assert.equal(matrixCellStatus(row,result,{...state,user:{role:'reader'}}),'stale');
 assert.equal(matrixCellStatus(row,result,{...state,sources:[{...state.sources[0],client:'other'}]}),'stale');
 assert.equal(matrixCellStatus({...row,kind:'source',id:'other'},result,state),'stale');
});
