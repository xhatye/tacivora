import test from 'node:test';
import assert from 'node:assert/strict';
import {extractMatrixCell} from '../src/matrix-extract.ts';
test('structured extraction never treats title-only or unrelated generic passages as proof of missing pieces',()=>{
 const col={id:'a',label:'Pièces manquantes',question:'Quelles pièces manquent ?',type:'list'};
 const doc={id:'s',kind:'source',version:1,name:'Pièces manquantes',text:'Julie est le contact. Les justificatifs sont classés dans le dossier partagé.'};
 assert.equal(extractMatrixCell(col,[doc]).evidence.length,0);
 const explicit={...doc,text:'Pièces manquantes : facture fournisseur et relevé bancaire. Les justificatifs sont classés.'};
 const result=extractMatrixCell(col,[explicit]);assert.equal(result.evidence.length,1);assert.ok(explicit.text.includes(result.evidence[0].quote));assert.equal('text' in result.evidence[0],false);
});
test('structured extraction flags conflicting contacts and keeps proof of each',()=>{
 const col={id:'a',question:'Qui suit ce dossier ?',type:'person'};
 const docs=[{id:'s',kind:'source',version:1,name:'Procédure',text:'Contact : Julie. Vérifier les justificatifs.'},{id:'t',kind:'source',version:1,name:'Note',text:'Contact : Camille. Vérifier les justificatifs.'}];
 const result=extractMatrixCell(col,docs);assert.equal(result.conflict,true);assert.match(result.answer,/Julie/);assert.match(result.answer,/Camille/);assert.equal(result.evidence.length,2);
});
